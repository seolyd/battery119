-- 할인 쿠폰·친구 초대 (2026-12-11)
-- 가입 쿠폰·초대 쿠폰은 집(동·호수)마다 한 번. 주문에 쓰면 order_id 가 채워지고, 주문이 취소되면 비운다.

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  dong text not null,
  ho text not null,
  kind text not null check (kind in ('signup', 'invited', 'referrer')),
  amount integer not null check (amount > 0),
  ref_id uuid,
  order_id uuid references orders(id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists coupons_customer on coupons (customer_id);
create index if not exists coupons_unit on coupons (dong, ho);
create index if not exists coupons_ref on coupons (ref_id);

-- 친구 초대 코드 (한 사람에 하나)
create table if not exists ref_codes (
  code text primary key check (code ~ '^[2-9A-HJKMNP-Z]{6}$'),
  customer_id uuid not null unique references customers(id),
  created_at timestamptz not null default now()
);

-- 주문에 쓴 할인
alter table orders add column if not exists discount integer not null default 0;
alter table orders add column if not exists coupon_id uuid references coupons(id) on delete set null;

alter table coupons enable row level security;
alter table ref_codes enable row level security;

-- 앱 서버만 읽고 쓴다 (0002와 같은 원칙)
grant select, insert, update, delete on coupons to service_role;
grant select, insert, update, delete on ref_codes to service_role;
