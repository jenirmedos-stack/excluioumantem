begin;
alter table private.people add column display_name text;
create or replace function public.tribunal(action text default 'read', payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 me uuid := auth.uid(); cfg private.room%rowtype; person private.people%rowtype; adm boolean;
 body text := btrim(coalesce(payload->>'text','')); target bigint; subject uuid; outbox jsonb;
 red integer; green integer; dirty boolean := false;
begin
 if me is null then raise exception 'Entre para participar.'; end if;
 if action <> 'read' then
   select * into strict cfg from private.room for update;
 else select * into strict cfg from private.room; end if;
 select exists(select 1 from private.admins where user_id=me) into adm;
 select * into person from private.people where id=me;
 if person.id is null then
  insert into private.people(id,seen) values(me,now()) on conflict (id) do nothing;
  select * into strict person from private.people where id=me;
 end if;
 case action
 when 'read' then null;
 when 'pulse' then update private.people set seen=now() where id=me;
 when 'vote' then
  if not cfg.opened or (payload->>'revision')::int is distinct from cfg.revision then raise exception 'A rodada mudou ou encerrou. Confira a votação.'; end if;
  if coalesce(payload->>'choice','') not in ('exclui','deixa') then raise exception 'Voto inválido.'; end if;
  insert into private.votes values(me,payload->>'choice') on conflict(id) do update set choice=excluded.choice where private.votes.choice<>excluded.choice;
  dirty := found;
 when 'nickname' then
  if length(body) not between 1 and 24 or body !~ '^[[:alnum:]À-ÖØ-öø-ÿ _-]+$' or body !~ '[[:alpha:]À-ÖØ-öø-ÿ]' or body ~* '(https?[:/]|www[.]|[[:alnum:]][.][[:alpha:]]{2,}|@|([0-9][ ()+./-]*){6}|[[:alnum:]]+://|meu (endereço|telefone|nome completo)|moro (na|no|em) |(rua|avenida|travessa) [[:alpha:]]+|filh[oa] da puta|caralho|porra|merda|foda|vai se foder)' then
   raise exception 'Escolha um apelido de até 24 caracteres, sem links, dados pessoais ou ofensas.';
  end if;
  update private.people set display_name=body where id=me and display_name is null;
  select * into strict person from private.people where id=me;
  dirty:=true;
 when 'send' then
  if person.muted or not cfg.chat then raise exception 'Envio de mensagens pausado.'; end if;
  if person.display_name is null then raise exception 'Escolha um apelido antes de enviar mensagens.'; end if;
  if length(body) not between 1 and 240 or body ~ '[[:cntrl:]]' then raise exception 'Escreva de 1 a 240 caracteres em uma linha.'; end if;
  if person.last_post > now()-make_interval(secs=>greatest(3,cfg.slow)) then raise exception 'Aguarde um pouco antes da próxima mensagem.'; end if;
  if body ~* '(https?[:/]|www[.]|[[:alnum:]][.][[:alpha:]]{2,}|@|([0-9][ ()+./-]*){6}|[[:alnum:]]+://|meu (endereço|telefone|nome completo)|moro (na|no|em) |(rua|avenida|travessa) [[:alpha:]]+|filh[oa] da puta|caralho|porra|merda|foda|vai se foder)' then raise exception 'Revise sua mensagem. Links, dados pessoais e ofensas são filtrados.'; end if;
  insert into private.messages(author,body) values(me,body);
  update private.people set last_post=now(),seen=now() where id=me;
  dirty:=true;
 when 'report','block' then
  target := (payload->>'id')::bigint;
  select author into strict subject from private.messages where id=target;
  if subject=me then raise exception 'Escolha uma mensagem de outro participante.'; end if;
  if action='report' then insert into private.reports values(me,target) on conflict do nothing;
  else insert into private.blocks values(me,subject) on conflict do nothing; end if;
 else
  if not adm then raise exception 'Acesso restrito à moderação.'; end if;
  case action
  when 'question' then
   if length(body) not between 3 and 140 then raise exception 'Use entre 3 e 140 caracteres.'; end if;
   update private.room set question=body, revision=revision+1; delete from private.votes;
  when 'open' then update private.room set opened=(payload->>'enabled')::boolean;
  when 'reset' then delete from private.votes; update private.room set revision=revision+1;
  when 'chat' then update private.room set chat=(payload->>'enabled')::boolean;
  when 'slow' then
   if coalesce((payload->>'seconds')::int,-1) not in (0,10,30,60) then raise exception 'Intervalo inválido.'; end if;
   update private.room set slow=(payload->>'seconds')::int;
  when 'notice' then
   if length(body)>240 then raise exception 'Máximo de 240 caracteres.'; end if;
   update private.room set notice=body;
  when 'delete' then delete from private.messages where id=(payload->>'id')::bigint;
  when 'mute' then update private.people set muted=(payload->>'enabled')::boolean where serial=(payload->>'serial')::bigint;
  else raise exception 'Ação inválida.'; end case;
  dirty:=true;
 end case;
 if dirty then update public.room_events set changed_at=clock_timestamp() where id=true; end if;
 select * into cfg from private.room;
 select count(*) filter(where choice='exclui'), count(*) filter(where choice='deixa') into red,green from private.votes;
 select coalesce(jsonb_agg(to_jsonb(m) order by m.id),'[]') into outbox from (
  select m.id,m.body,m.stamp,p.serial,coalesce(p.display_name,private.nickname(p.serial)) as nick,m.author=me as mine from private.messages m join private.people p on p.id=m.author
  where not exists(select 1 from private.blocks b where b.owner_id=me and b.subject=m.author) order by m.id desc limit 80
 ) m;
 return jsonb_build_object('question',cfg.question,'revision',cfg.revision,'opened',cfg.opened,'chat',cfg.chat,'slow',cfg.slow,'notice',cfg.notice,
 'hasNickname',person.display_name is not null,'nick',coalesce(person.display_name,private.nickname(person.serial)),'serial',person.serial,'admin',adm,'exclui',red,'deixa',green,'choice',(select choice from private.votes where id=me),
 'online',(select count(*) from private.people where seen>now()-interval '45 seconds'),'messages',outbox,
 'reports',case when adm then (select coalesce(jsonb_agg(to_jsonb(r)),'[]') from (select m.id,m.body,p.serial,coalesce(p.display_name,private.nickname(p.serial)) as nick,count(*) as reports from private.reports f join private.messages m on m.id=f.message_id join private.people p on p.id=m.author group by m.id,p.serial,p.display_name order by m.id desc limit 100) r) else '[]' end,
 'muted',case when adm then (select coalesce(jsonb_agg(jsonb_build_object('serial',serial,'nick',coalesce(display_name,private.nickname(serial)))),'[]') from private.people where muted) else '[]' end);
end $$;
commit;
