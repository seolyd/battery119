-- 비밀번호를 잊은 고객의 계정 삭제 (2026-12-08)
-- 주문 기록은 남겨야 해서 계정 줄을 지우지 않고 deleted_at 으로 표시한다.
-- 삭제된 계정은 로그인할 수 없고, 세대 3명 제한과 같은 번호 중복 검사에서 빠져서 다시 가입할 수 있다.

alter table customers add column if not exists deleted_at timestamptz;

drop index if exists customers_unit_phone;
create unique index if not exists customers_unit_phone
  on customers (dong, ho, (regexp_replace(phone, '\D', '', 'g')))
  where phone is not null and phone <> '' and deleted_at is null;

create or replace function customers_unit_limit() returns trigger
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('customers:' || new.dong || '-' || new.ho));
  if (select count(*) from customers where dong = new.dong and ho = new.ho and deleted_at is null) >= 3 then
    raise exception 'UNIT_FULL';
  end if;
  return new;
end;
$$;
