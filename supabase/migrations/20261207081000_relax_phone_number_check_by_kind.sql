-- 番号の形は種別ごとに変える。050はこれまで通り、携帯は070/080/090、
-- SIMは識別子なので形を決めない（空だけ弾く）。
alter table public.phone_050_numbers
  drop constraint if exists phone_050_numbers_phone_number_check;

alter table public.phone_050_numbers
  add constraint phone_050_numbers_phone_number_check check (
    case kind
      when '050' then phone_number ~ '^050[0-9]{8}$'
      when '携帯' then phone_number ~ '^0[789]0[0-9]{8}$'
      else length(btrim(phone_number)) between 1 and 60
    end
  );
