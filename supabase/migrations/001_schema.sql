-- MOTTADAMS LOCK :: 001 schema, triggers, indexes
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- 1. profiles -------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  mobile text,
  avatar_path text,
  role text not null default 'user' check (role in ('user','admin','super_admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  storage_quota_bytes bigint not null default 1073741824 check (storage_quota_bytes >= 0),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));
create index profiles_status_idx on public.profiles (status);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- 10. user_settings -------------------------------------------------------
create table public.user_settings (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  language text not null default 'en' check (language in ('en','te')),
  notify_expiry boolean not null default true,
  notify_sharing boolean not null default true,
  notify_activity boolean not null default true,
  notify_email boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger user_settings_updated before update on public.user_settings for each row execute function public.set_updated_at();

-- 3. document_categories --------------------------------------------------
create table public.document_categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  group_key text not null check (group_key in ('property','identity','education','government','financial','personal')),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  check ((is_system and owner_id is null) or (not is_system and owner_id is not null))
);
create unique index document_categories_system_slug on public.document_categories (slug) where owner_id is null;
create unique index document_categories_owner_slug on public.document_categories (owner_id, slug) where owner_id is not null;
create index document_categories_group_idx on public.document_categories (group_key);

-- 4. folders (general folders and properties) -----------------------------
create table public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default 'general' check (kind in ('general','property')),
  survey_number text,
  location text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index folders_owner_idx on public.folders (owner_id, kind);
create trigger folders_updated before update on public.folders for each row execute function public.set_updated_at();

-- 2. documents ------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  category_id uuid references public.document_categories(id) on delete set null,
  folder_id uuid references public.folders(id) on delete set null,
  file_name text not null,
  file_ext text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null unique,
  issue_date date,
  expiry_date date,
  issuing_authority text,
  reference_number text,
  institution text,
  academic_year text,
  qualification text,
  course text,
  is_favourite boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index documents_owner_active_idx on public.documents (owner_id, deleted_at, created_at desc);
create index documents_owner_expiry_idx on public.documents (owner_id, expiry_date) where expiry_date is not null;
create index documents_category_idx on public.documents (category_id);
create index documents_folder_idx on public.documents (folder_id);
create trigger documents_updated before update on public.documents for each row execute function public.set_updated_at();

-- 6. family_groups / 7. family_members ------------------------------------
create table public.family_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index family_groups_owner_idx on public.family_groups (owner_id);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.family_groups(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  email text not null,
  role text not null default 'other' check (role in ('spouse','parent','child','sibling','relative','other')),
  permission text not null default 'view' check (permission in ('view','download','upload','manage')),
  status text not null default 'pending' check (status in ('pending','active')),
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  unique (group_id, email)
);
create index family_members_user_idx on public.family_members (user_id);
create index family_members_email_idx on public.family_members (lower(email));

-- 5. shared_documents (family sharing, explicit per document) --------------
create table public.shared_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  group_id uuid not null references public.family_groups(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  permission text not null default 'view' check (permission in ('view','download')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (document_id, member_id)
);
create index shared_documents_member_idx on public.shared_documents (member_id) where revoked_at is null;

-- temporary share links ----------------------------------------------------
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  token_hash text not null unique,
  password_hash text,
  expires_at timestamptz not null,
  max_views integer check (max_views is null or max_views > 0),
  view_count integer not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index share_links_owner_idx on public.share_links (owner_id, created_at desc);

create table public.share_events (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.share_links(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  event text not null,
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index share_events_link_idx on public.share_events (link_id, created_at desc);

-- 8. notifications ----------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('expiry','upload','download','family_invite','shared','security','account')),
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  dedupe_key text,
  created_at timestamptz not null default now(),
  unique (owner_id, dedupe_key)
);
create index notifications_owner_idx on public.notifications (owner_id, is_read, created_at desc);

-- 9. audit_logs --------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  owner_id uuid,
  action text not null,
  entity text,
  entity_id text,
  ip text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_action_idx on public.audit_logs (action, created_at desc);
create index audit_logs_owner_idx on public.audit_logs (owner_id, created_at desc);

-- abuse reports ---------------------------------------------------------------
create table public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  share_link_id uuid references public.share_links(id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  resolved_by uuid references public.profiles(id) on delete set null
);
create index abuse_reports_status_idx on public.abuse_reports (status, created_at desc);

-- new auth user -> profile + settings ---------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data->>'full_name', ''));
  insert into public.user_settings (owner_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
