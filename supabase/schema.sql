-- รันครั้งเดียวใน Supabase > SQL Editor
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  no bigint generated always as identity,
  customer_name text not null check (char_length(customer_name) between 1 and 40),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30 and pg_column_size(items) < 8000),
  total integer not null check (total between 0 and 100000),
  status text not null default 'new' check (status in ('new', 'done', 'closed')),
  created_at timestamptz not null default now()
);
create table public.owners (user_id uuid primary key references auth.users on delete cascade);

alter table public.orders enable row level security;
alter table public.owners enable row level security;

create policy "own row" on public.owners for select to authenticated using (user_id = auth.uid());
create policy "owner reads" on public.orders for select to authenticated
  using (exists (select 1 from public.owners where user_id = auth.uid()));
create policy "owner updates" on public.orders for update to authenticated
  using (exists (select 1 from public.owners where user_id = auth.uid()))
  with check (exists (select 1 from public.owners where user_id = auth.uid()));

grant select on public.owners to authenticated;
grant select, update (status) on public.orders to authenticated;

-- ลูกค้าไม่มีสิทธิ์อ่านตาราง ใช้ได้แค่สองฟังก์ชันนี้
create function public.place_order(p_name text, p_items jsonb, p_total integer) returns json
language sql security definer set search_path = '' as $$
  insert into public.orders (customer_name, items, total) values (trim(p_name), p_items, p_total)
  returning json_build_object('id', id, 'no', no);
$$;
create function public.order_status(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select status from public.orders where id = p_id;
$$;
revoke execute on function public.place_order, public.order_status from public;
grant execute on function public.place_order, public.order_status to anon, authenticated;
