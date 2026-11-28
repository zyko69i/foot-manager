create table if not exists public.club_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  data_key text not null check (char_length(data_key) between 1 and 120),
  data_value jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, data_key)
);
create index if not exists club_data_updated_at_idx on public.club_data (user_id, updated_at desc);
create or replace function public.set_club_data_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists set_club_data_updated_at on public.club_data;
create trigger set_club_data_updated_at before update on public.club_data
for each row execute function public.set_club_data_updated_at();
alter table public.club_data enable row level security;
create policy "Users can read their own club data" on public.club_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their own club data" on public.club_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own club data" on public.club_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own club data" on public.club_data for delete to authenticated using ((select auth.uid()) = user_id);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-documents','player-documents',false,20971520,array['application/pdf','image/jpeg','image/png','image/webp','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
create policy "Users can read their own player documents" on storage.objects for select to authenticated using (bucket_id='player-documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Users can upload their own player documents" on storage.objects for insert to authenticated with check (bucket_id='player-documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Users can update their own player documents" on storage.objects for update to authenticated using (bucket_id='player-documents' and (storage.foldername(name))[1]=(select auth.uid())::text) with check (bucket_id='player-documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Users can delete their own player documents" on storage.objects for delete to authenticated using (bucket_id='player-documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
