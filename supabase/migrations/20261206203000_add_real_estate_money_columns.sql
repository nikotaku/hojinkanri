-- 物件ごとの月額の収入と支出（円）。収支は差で出すので列は持たない。
alter table public.real_estate_properties
  add column if not exists monthly_income integer,
  add column if not exists monthly_cost integer;

comment on column public.real_estate_properties.monthly_income is '月額の収入（受け取る家賃など、円）';
comment on column public.real_estate_properties.monthly_cost is '月額の支出（支払う家賃・管理費など、円）';
