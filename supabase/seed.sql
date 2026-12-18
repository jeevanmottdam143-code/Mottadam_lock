-- MOTTADAMS LOCK :: administrator bootstrap (run manually, once, in the Supabase SQL editor)
-- There is deliberately NO public admin registration route. Register a normal account first,
-- then promote it here. Replace the e-mail address.
update public.profiles set role = 'super_admin' where lower(email) = lower('you@example.com');
-- Optional: raise or lower one user's storage quota (bytes)
-- update public.profiles set storage_quota_bytes = 1073741824 where lower(email) = lower('someone@example.com');
