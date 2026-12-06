-- 不動産スプレッドシート（物件・契約・設備を1行ずつ持つ）。
create table if not exists public.real_estate_properties (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  name text not null default '',
  tags text[] not null default '{}',
  address text not null default '',
  contract_holder text not null default '',
  contract_start date,
  contract_end date,
  internet text not null default '',
  auto_lock text not null default '',
  caretaker text not null default '',
  mailbox text not null default '',
  key_count integer,
  renewal_fee text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.real_estate_properties is '不動産スプレッドシートの各行';
comment on column public.real_estate_properties.sort_order is '表示順（小さいほど上）';
comment on column public.real_estate_properties.tags is '賃貸中 / 自社所有 / 解約 / テンプレート';
comment on column public.real_estate_properties.mailbox is '郵便ポストの開け方';

create index if not exists real_estate_properties_order_idx
  on public.real_estate_properties (sort_order, created_at);

alter table public.real_estate_properties enable row level security;

-- 他のテーブルと同じく、ログイン無しで使う管理画面から読み書きする。
drop policy if exists "real estate properties are accessible" on public.real_estate_properties;
create policy "real estate properties are accessible"
  on public.real_estate_properties for all
  to anon, authenticated
  using (true) with check (true);
