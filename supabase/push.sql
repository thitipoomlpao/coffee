-- รันครั้งเดียวใน Supabase > SQL Editor (หลัง schema.sql)
create table public.push_subscriptions (
  order_id uuid primary key references public.orders on delete cascade,
  subscription jsonb not null check (subscription->>'endpoint' like 'https://%' and pg_column_size(subscription) < 4000)
);
alter table public.push_subscriptions enable row level security;

create function public.save_push(p_id uuid, p_sub jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.push_subscriptions (order_id, subscription)
  select id, p_sub from public.orders where id = p_id and status = 'new'
  on conflict (order_id) do update set subscription = excluded.subscription;
$$;
revoke execute on function public.save_push from public;
grant execute on function public.save_push to anon, authenticated;

-- สิทธิ์ของ Edge Function
grant select on public.owners, public.orders, public.push_subscriptions to service_role;
