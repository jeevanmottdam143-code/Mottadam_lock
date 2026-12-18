-- MOTTADAMS LOCK :: 004 aggregate functions (called by the API with the service role only)
create or replace function public.owner_overview(p_owner uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total_documents',  count(*) filter (where d.deleted_at is null),
    'trashed_documents',count(*) filter (where d.deleted_at is not null),
    'favourites',       count(*) filter (where d.deleted_at is null and d.is_favourite),
    'expiring_soon',    count(*) filter (where d.deleted_at is null and d.expiry_date is not null and d.expiry_date <= current_date + 30),
    'storage_used',     coalesce(sum(d.size_bytes), 0),
    'total_files',      count(*),
    'folders',          (select count(*) from public.folders f where f.owner_id = p_owner),
    'by_group', coalesce((
        select jsonb_object_agg(g.group_key, g.c) from (
          select c.group_key, count(*) c
          from public.documents d2 join public.document_categories c on c.id = d2.category_id
          where d2.owner_id = p_owner and d2.deleted_at is null group by c.group_key) g), '{}'::jsonb),
    'storage_by_group', coalesce((
        select jsonb_object_agg(g.group_key, g.b) from (
          select coalesce(c.group_key, 'uncategorised') group_key, sum(d2.size_bytes) b
          from public.documents d2 left join public.document_categories c on c.id = d2.category_id
          where d2.owner_id = p_owner group by 1) g), '{}'::jsonb)
  )
  from public.documents d where d.owner_id = p_owner;
$$;

create or replace function public.admin_overview() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total_users',      (select count(*) from public.profiles),
    'active_users',     (select count(*) from public.profiles where status = 'active' and last_seen_at > now() - interval '30 days'),
    'suspended_users',  (select count(*) from public.profiles where status = 'suspended'),
    'total_documents',  (select count(*) from public.documents where deleted_at is null),
    'total_storage',    (select coalesce(sum(size_bytes), 0) from public.documents),
    'new_7d',           (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'new_30d',          (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'growth', (
      select coalesce(jsonb_agg(jsonb_build_object('day', to_char(d, 'YYYY-MM-DD'), 'users', coalesce(c.n, 0)) order by d), '[]'::jsonb)
      from generate_series(current_date - 29, current_date, interval '1 day') d
      left join (select created_at::date as day, count(*) n from public.profiles group by 1) c on c.day = d::date),
    'uploads', (
      select coalesce(jsonb_agg(jsonb_build_object('day', to_char(d, 'YYYY-MM-DD'), 'bytes', coalesce(c.b, 0), 'files', coalesce(c.n, 0)) order by d), '[]'::jsonb)
      from generate_series(current_date - 29, current_date, interval '1 day') d
      left join (select created_at::date as day, sum(size_bytes) b, count(*) n from public.documents group by 1) c on c.day = d::date),
    'storage_by_group', coalesce((
      select jsonb_object_agg(g.group_key, g.b) from (
        select coalesce(c.group_key, 'uncategorised') group_key, sum(d.size_bytes) b
        from public.documents d left join public.document_categories c on c.id = d.category_id group by 1) g), '{}'::jsonb)
  );
$$;

revoke all on function public.owner_overview(uuid) from public, anon, authenticated;
revoke all on function public.admin_overview() from public, anon, authenticated;
grant execute on function public.owner_overview(uuid) to service_role;
grant execute on function public.admin_overview() to service_role;
