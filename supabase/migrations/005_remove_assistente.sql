begin;
do $migration$
declare
  definition text := pg_get_functiondef('public.tribunal(text,jsonb)'::regprocedure);
  mention_filter text := $rule$if regexp_replace(body, '(^|[[:space:]])@chat(?=$|[[:space:]!?,])', '\1chat', 'gi') ~* $rule$;
begin
  definition := replace(definition, mention_filter, 'if body ~* ');
  execute replace(definition, 'm.author=me as mine,p.assistant as assistant', 'm.author=me as mine');
end $migration$;
update private.people set display_name='Moderação', assistant=false where assistant;
update public.room_events set changed_at=clock_timestamp() where id;
commit;
