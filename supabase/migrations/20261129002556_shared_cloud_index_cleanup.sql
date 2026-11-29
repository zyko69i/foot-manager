drop index if exists public.club_categories_club_code_uidx;
create index if not exists club_shared_data_updated_by_idx on public.club_shared_data(updated_by);
