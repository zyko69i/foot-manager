create table if not exists public.club_shared_data (
  club_id uuid not null references public.clubs(id) on delete cascade,
  scope_key text not null check (scope_key = 'global' or scope_key ~ '^U([6-9]|1[0-8])$'),
  data_key text not null check (char_length(data_key) between 1 and 120),
  data_value jsonb not null default '{}'::jsonb,
  updated_by uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (club_id, scope_key, data_key)
);
alter table public.club_shared_data enable row level security;
grant select, insert, update, delete on public.club_shared_data to authenticated;
revoke all on public.club_shared_data from anon;
drop policy if exists club_shared_data_scope on public.club_shared_data;
create policy club_shared_data_scope on public.club_shared_data
for all to authenticated
using (
  club_id = private.current_club_id()
  and (
    private.current_role() in ('admin','secretary')
    or (
      scope_key <> 'global'
      and exists (
        select 1 from public.club_categories c
        where c.club_id = club_shared_data.club_id
          and c.code = club_shared_data.scope_key
          and private.can_access_category(c.id)
      )
    )
  )
)
with check (
  club_id = private.current_club_id()
  and updated_by = (select auth.uid())
  and (
    private.current_role() in ('admin','secretary')
    or (
      scope_key <> 'global'
      and exists (
        select 1 from public.club_categories c
        where c.club_id = club_shared_data.club_id
          and c.code = club_shared_data.scope_key
          and private.can_access_category(c.id)
      )
    )
  )
);
create index if not exists club_shared_data_club_scope_idx on public.club_shared_data(club_id, scope_key);
create unique index if not exists club_categories_club_code_uidx on public.club_categories(club_id, code);

create or replace function public.bootstrap_foot_manager_club(club_name text, admin_full_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid;
  clean_club text := left(trim(coalesce(club_name,'')),120);
  clean_name text := left(trim(coalesce(admin_full_name,'')),120);
  age integer;
begin
  if auth.uid() is null then raise exception 'Authentification requise'; end if;
  if clean_club = '' or clean_name = '' then raise exception 'Nom du club et nom du responsable obligatoires'; end if;
  perform pg_advisory_xact_lock(hashtext('foot-manager-bootstrap'));
  select club_id into cid from public.profiles where user_id = auth.uid() and active = true limit 1;
  if cid is not null then return cid; end if;
  if exists(select 1 from public.profiles) then raise exception 'Installation initiale déjà effectuée'; end if;
  insert into public.clubs(name) values(clean_club) returning id into cid;
  insert into public.profiles(user_id,club_id,full_name,role,active)
  values(auth.uid(),cid,clean_name,'admin',true);
  for age in 6..18 loop
    insert into public.club_categories(club_id,code,label,active)
    values(cid,'U'||age,'U'||age,true);
  end loop;
  return cid;
end;
$$;
revoke all on function public.bootstrap_foot_manager_club(text,text) from public, anon;
grant execute on function public.bootstrap_foot_manager_club(text,text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname='supabase_realtime' and schemaname='public' and tablename='club_shared_data'
     ) then
    alter publication supabase_realtime add table public.club_shared_data;
  end if;
end $$;
