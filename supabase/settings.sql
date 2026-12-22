-- รันครั้งเดียวใน Supabase > SQL Editor (หลัง schema.sql)
create table public.shop_settings (
  id int primary key check (id = 1),
  data jsonb not null default '{}' check (pg_column_size(data) < 20000)
);
alter table public.shop_settings enable row level security;
create policy "anyone reads" on public.shop_settings for select using (true);
create policy "owner updates" on public.shop_settings for update to authenticated
  using (exists (select 1 from public.owners where user_id = auth.uid()))
  with check (exists (select 1 from public.owners where user_id = auth.uid()));
grant select on public.shop_settings to anon, authenticated;
grant update (data) on public.shop_settings to authenticated;
insert into public.shop_settings (id) values (1);
