-- รันครั้งเดียวใน Supabase > SQL Editor (หลัง push.sql)
create table public.owner_push (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subscription jsonb not null check (pg_column_size(subscription) < 4000)
);
alter table public.owner_push enable row level security;
create policy "owner devices" on public.owner_push for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.owners where user_id = auth.uid()));
grant select, insert on public.owner_push to authenticated;

alter table public.orders add column owner_notified boolean not null default false;
grant select, delete on public.owner_push to service_role;
grant update (owner_notified) on public.orders to service_role;
