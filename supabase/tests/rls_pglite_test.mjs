import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const db = new PGlite();
const dir = '/home/claude/mottadams-lock/supabase/migrations/';
await db.exec(`
 create role anon nologin; create role authenticated nologin; create role service_role nologin;
 create schema auth; create schema storage;
 create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),'')::jsonb,'{}'::jsonb) $$;
 create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
 create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
 create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
 alter table storage.objects enable row level security;
 grant usage on schema public, auth, storage to authenticated, anon, service_role;
`);
const run = async (f) => { await db.exec(fs.readFileSync(dir + f, 'utf8').replace(/create extension[^;]*;/i, '')); console.log('OK', f); };
await run('001_schema.sql'); await run('002_categories.sql');
// Supabase grants full table privileges to authenticated by default BEFORE our migrations tighten them
await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated; grant select on all tables in schema storage to authenticated;`);
await run('003_rls_storage.sql'); await run('004_functions.sql');
const a = '11111111-1111-1111-1111-111111111111', b = '22222222-2222-2222-2222-222222222222';
await db.exec(`insert into auth.users (id,email) values ('${a}','a@x.com'),('${b}','b@x.com');`);
console.log('profiles', (await db.query('select count(*)::int c from public.profiles')).rows[0].c, 'categories', (await db.query('select count(*)::int c from public.document_categories')).rows[0].c);
await db.exec(`insert into public.documents (owner_id,title,file_name,file_ext,mime_type,size_bytes,storage_path) values ('${a}','A doc','x.pdf','pdf','application/pdf',100,'${a}/x.pdf');`);
console.log('overview', JSON.stringify((await db.query(`select public.owner_overview('${a}') o`)).rows[0].o).slice(0,200));
console.log('admin_overview ok', Object.keys((await db.query(`select public.admin_overview() o`)).rows[0].o).length, 'keys');
const asUser = async (id, sql) => { await db.exec(`set role authenticated; select set_config('request.jwt.claims','{"sub":"${id}","email":"x@x.com"}',false);`); try { return (await db.query(sql)).rows; } finally { await db.exec('reset role'); } };
console.log('B sees A doc rows  :', (await asUser(b, `select * from public.documents`)).length, '(expect 0)');
console.log('A sees own doc rows:', (await asUser(a, `select * from public.documents`)).length, '(expect 1)');
console.log('B sees A profile   :', (await asUser(b, `select * from public.profiles where id='${a}'`)).length, '(expect 0)');
let denied = false; try { await asUser(b, `update public.profiles set role='super_admin' where id='${b}'`); } catch (e) { denied = /permission denied/.test(e.message); }
console.log('self-promote blocked:', denied, '(expect true)');
console.log('B updates A doc    :', (await asUser(b, `with u as (update public.documents set title='hacked' returning 1) select * from u`)).length, '(expect 0)');
console.log('A anon rpc blocked :', await asUser(a, `select public.owner_overview('${a}')`).then(() => 'NOT blocked', () => 'blocked'));
