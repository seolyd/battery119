-- 한 세대(동·호수)에 최대 3명까지 가입 (2026-12-06)
-- 같은 세대 안에서는 휴대폰 번호로 계정을 구분한다. 로그인은 동·호수 + 휴대폰 번호 + 비밀번호.

-- 1. 세대당 한 계정 제한을 푼다
alter table customers drop constraint if exists customers_dong_ho_key;

-- 2. 같은 세대에 같은 번호로 두 번 가입하지 못하게 한다 (하이픈 등은 빼고 숫자만 비교)
create unique index if not exists customers_unit_phone
  on customers (dong, ho, (regexp_replace(phone, '\D', '', 'g')))
  where phone is not null and phone <> '';

create index if not exists customers_unit on customers (dong, ho);

-- 3. 한 세대에 최대 3명
create or replace function customers_unit_limit() returns trigger
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('customers:' || new.dong || '-' || new.ho));
  if (select count(*) from customers where dong = new.dong and ho = new.ho) >= 3 then
    raise exception 'UNIT_FULL';
  end if;
  return new;
end;
$$;

drop trigger if exists customers_unit_limit on customers;
create trigger customers_unit_limit before insert on customers
  for each row execute function customers_unit_limit();
