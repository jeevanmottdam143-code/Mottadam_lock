-- MOTTADAMS LOCK :: RLS smoke test. Run in the Supabase SQL editor AFTER registering two real accounts.
-- Replace the two UUIDs with ids from  select id, email from public.profiles;
-- Every "expected" line should hold. The whole thing is rolled back, nothing is kept.
begin;
do $$
declare
  a uuid := '00000000-0000-0000-0000-00000000000a';  -- user A  (REPLACE)
  b uuid := '00000000-0000-0000-0000-00000000000b';  -- user B  (REPLACE)
  doc uuid; n int;
begin
  insert into public.documents (owner_id, title, file_name, file_ext, mime_type, size_bytes, storage_path)
  values (a, 'RLS test', 'x.pdf', 'pdf', 'application/pdf', 1, a::text || '/rls-test.pdf') returning id into doc;

  perform set_config('role', 'authenticated', true);

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.documents where id = doc;
  assert n = 0, 'FAIL: user B can read user A document';
  update public.documents set title = 'hacked' where id = doc;
  get diagnostics n = row_count;
  assert n = 0, 'FAIL: user B can update user A document';
  begin
    update public.profiles set role = 'super_admin' where id = b;
    raise exception 'FAIL: user can promote themselves';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.documents where id = doc;
  assert n = 1, 'FAIL: owner cannot read own document';

  raise notice 'RLS smoke test passed';
end $$;
rollback;
