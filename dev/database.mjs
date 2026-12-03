import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'

export async function database(directory) {
  const db = new PGlite(directory)
  const existing = await db.query("select to_regprocedure('public.tribunal(text,jsonb)') as fn")
  if (!existing.rows[0].fn) {
    await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create publication supabase_realtime;
  `)
  await db.exec(await readFile(new URL('../supabase/migrations/001_tribunal.sql', import.meta.url),'utf8'))
  }
  const column = await db.query("select 1 from information_schema.columns where table_schema='private' and table_name='people' and column_name='display_name'")
  if (!column.rows.length) await db.exec(await readFile(new URL('../supabase/migrations/002_apelido.sql', import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/003_mencao_chat.sql', import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/004_avatar_assistente.sql', import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/005_remove_assistente.sql', import.meta.url),'utf8'))
  return db
}
export async function invoke(db, id, action='read', payload={}) {
  return db.transaction(async tx => {
    await tx.query('insert into auth.users values ($1) on conflict do nothing',[id])
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id])
    await tx.exec('set local role authenticated')
    const res = await tx.query('select public.tribunal($1,$2) as state',[action,JSON.stringify(payload)])
    return res.rows[0].state
  })
}

