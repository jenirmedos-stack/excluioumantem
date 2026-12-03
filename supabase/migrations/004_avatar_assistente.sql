begin;
alter table private.people add column if not exists assistant boolean not null default false;
create unique index if not exists people_one_assistant on private.people(assistant) where assistant;
do $migration$
declare
  definition text := pg_get_functiondef('public.tribunal(text,jsonb)'::regprocedure);
begin
  if strpos(definition, 'p.assistant as assistant') = 0 then
    if strpos(definition,'m.author=me as mine') = 0 then
      raise exception 'Consulta de mensagens não reconhecida';
    end if;
    execute replace(definition,'m.author=me as mine','m.author=me as mine,p.assistant as assistant');
  end if;
end $migration$;
commit;
