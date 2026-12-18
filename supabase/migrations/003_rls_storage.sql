-- MOTTADAMS LOCK :: 003 Row Level Security + private storage buckets
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('admin','super_admin') and status = 'active');
$$;

alter table public.profiles            enable row level security;
alter table public.user_settings       enable row level security;
alter table public.document_categories enable row level security;
alter table public.folders             enable row level security;
alter table public.documents           enable row level security;
alter table public.family_groups       enable row level security;
alter table public.family_members      enable row level security;
alter table public.shared_documents    enable row level security;
alter table public.share_links         enable row level security;
alter table public.share_events        enable row level security;
alter table public.notifications       enable row level security;
alter table public.audit_logs          enable row level security;
alter table public.abuse_reports       enable row level security;

-- profiles: read own; users can only change harmless columns
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_select_admin on public.profiles for select to authenticated using (public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name, mobile, avatar_path) on public.profiles to authenticated;

-- user_settings
create policy settings_own on public.user_settings for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- categories: system ones are readable by everyone signed in; custom ones are private
create policy categories_select on public.document_categories for select to authenticated
  using (is_system or owner_id = auth.uid());
create policy categories_insert on public.document_categories for insert to authenticated
  with check (owner_id = auth.uid() and not is_system);
create policy categories_update on public.document_categories for update to authenticated
  using (owner_id = auth.uid() and not is_system) with check (owner_id = auth.uid() and not is_system);
create policy categories_delete on public.document_categories for delete to authenticated
  using (owner_id = auth.uid() and not is_system);

-- folders
create policy folders_own on public.folders for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- documents: owner, or a family member the owner explicitly shared this document with
create policy documents_select on public.documents for select to authenticated using (
  owner_id = auth.uid()
  or exists (
    select 1 from public.shared_documents s
    join public.family_members m on m.id = s.member_id
    where s.document_id = documents.id and s.revoked_at is null
      and m.user_id = auth.uid() and m.status = 'active')
);
create policy documents_insert on public.documents for insert to authenticated with check (owner_id = auth.uid());
create policy documents_update on public.documents for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy documents_delete on public.documents for delete to authenticated using (owner_id = auth.uid());

-- family
create policy family_members_select on public.family_members for select to authenticated using (
  owner_id = auth.uid() or user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email',''))
);
create policy family_members_owner_write on public.family_members for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy family_members_leave on public.family_members for delete to authenticated using (user_id = auth.uid());

create policy family_groups_select on public.family_groups for select to authenticated using (
  owner_id = auth.uid()
  or exists (select 1 from public.family_members m where m.group_id = family_groups.id and m.user_id = auth.uid() and m.status = 'active')
);
create policy family_groups_owner_write on public.family_groups for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy shared_documents_select on public.shared_documents for select to authenticated using (
  owner_id = auth.uid()
  or exists (select 1 from public.family_members m where m.id = shared_documents.member_id and m.user_id = auth.uid() and m.status = 'active')
);
create policy shared_documents_owner_write on public.shared_documents for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- share links: owner can see / revoke. Public access always goes through the API (token + password checks).
create policy share_links_select on public.share_links for select to authenticated using (owner_id = auth.uid());
create policy share_links_update on public.share_links for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy share_events_select on public.share_events for select to authenticated using (owner_id = auth.uid());

-- notifications
create policy notifications_select on public.notifications for select to authenticated using (owner_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (owner_id = auth.uid());

-- audit logs: users read their own trail, admins read all; inserts only through the API (service role)
create policy audit_select_own on public.audit_logs for select to authenticated using (owner_id = auth.uid() or actor_id = auth.uid());
create policy audit_select_admin on public.audit_logs for select to authenticated using (public.is_admin());

-- abuse reports
create policy reports_insert on public.abuse_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_select_admin on public.abuse_reports for select to authenticated using (public.is_admin());

-- Storage: private buckets, first folder of every object path must be the owner's user id
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = 26214400;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;

create policy documents_bucket_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy documents_bucket_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy documents_bucket_update on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy documents_bucket_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy avatars_bucket_all on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
