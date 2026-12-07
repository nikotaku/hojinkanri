-- 物件ごと・月ごとの収入と支出。過去の月もそのまま残す。
create table if not exists public.real_estate_monthly_revenue (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.real_estate_properties(id) on delete cascade,
  -- 必ずその月の1日を入れる
  month date not null,
  income integer,
  cost integer,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, month)
);

comment on table public.real_estate_monthly_revenue is '物件ごとの月別の収入・支出（過去分も残す）';
comment on column public.real_estate_monthly_revenue.month is 'その月の1日（YYYY-MM-01）';

create index if not exists real_estate_monthly_revenue_month_idx
  on public.real_estate_monthly_revenue (month desc);

alter table public.real_estate_monthly_revenue enable row level security;

drop policy if exists "real estate monthly revenue is accessible" on public.real_estate_monthly_revenue;
create policy "real estate monthly revenue is accessible"
  on public.real_estate_monthly_revenue for all
  to anon, authenticated
  using (true) with check (true);

-- 物件に直接付けていた今の金額は、今月の行として移す（入っていれば）。
insert into public.real_estate_monthly_revenue (property_id, month, income, cost)
select id, date_trunc('month', (now() at time zone 'Asia/Tokyo'))::date, monthly_income, monthly_cost
from public.real_estate_properties
where monthly_income is not null or monthly_cost is not null
on conflict (property_id, month) do update
  set income = coalesce(excluded.income, public.real_estate_monthly_revenue.income),
      cost = coalesce(excluded.cost, public.real_estate_monthly_revenue.cost),
      updated_at = now();

-- 二重に持たないよう、物件側の金額列は落とす。
alter table public.real_estate_properties
  drop column if exists monthly_income,
  drop column if exists monthly_cost;
