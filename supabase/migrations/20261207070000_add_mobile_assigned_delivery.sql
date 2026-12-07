-- 契約端末の割り当て先（送り先）。
alter table public.mobile_contract_details
  add column if not exists assigned_postal_code text,
  add column if not exists assigned_address text,
  add column if not exists recipient_name text;

comment on column public.mobile_contract_details.assigned_postal_code is '払い当て郵便番号（123-4567）';
comment on column public.mobile_contract_details.assigned_address is '払い当て住所';
comment on column public.mobile_contract_details.recipient_name is '受取人';
