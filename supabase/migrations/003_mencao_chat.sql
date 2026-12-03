-- Permite a palavra @chat isolada. O filtro continua examinando o restante
-- da mensagem original, inclusive domínios, telefones e linguagem ofensiva.
do $migration$
declare
  definition text := pg_get_functiondef('public.tribunal(text,jsonb)'::regprocedure);
  original text := 'if body ~* ';
  replacement text := $rule$if regexp_replace(body, '(^|[[:space:]])@chat(?=$|[[:space:]!?,])', '\1chat', 'gi') ~* $rule$;
begin
  if strpos(definition, original) > 0 then
    execute replace(definition, original, replacement);
  elsif strpos(definition, replacement) = 0 then
    raise exception 'Filtro de mensagens não reconhecido';
  end if;
end $migration$;
