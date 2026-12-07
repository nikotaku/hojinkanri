-- 050番号だけでなく、携帯番号とSIMも同じ表で管理する。
alter table public.phone_050_numbers
  add column if not exists kind text not null default '050',
  add column if not exists contract_start date,
  add column if not exists contract_end date;

-- 既存の行はすべて050番号。
update public.phone_050_numbers set kind = '050' where kind is null or kind = '';

alter table public.phone_050_numbers
  drop constraint if exists phone_050_numbers_kind_check;
alter table public.phone_050_numbers
  add constraint phone_050_numbers_kind_check check (kind in ('050', '携帯', 'SIM'));

comment on column public.phone_050_numbers.kind is '契約の種別（050 / 携帯 / SIM）';
comment on column public.phone_050_numbers.contract_start is '契約期間の開始日';
comment on column public.phone_050_numbers.contract_end is '契約期間の終了日';

create index if not exists phone_050_numbers_kind_idx on public.phone_050_numbers (kind);
