-- 칼·가위 연마 서비스 추가 (2026-12-04)
-- 주문 종류에 knife를 더하고, 여러 품목(칼 종류별 개수)과 수거·배송비를 저장한다.

alter table orders drop constraint if exists orders_category_check;
alter table orders add constraint orders_category_check check (category in ('cordless', 'robot', 'knife'));

-- [{code, label, qty, unitPrice, quote}]
alter table orders add column if not exists items jsonb not null default '[]'::jsonb;
-- 결제 금액에 들어 있는 수거·배송비
alter table orders add column if not exists delivery_fee integer not null default 0 check (delivery_fee >= 0);

insert into partners (id, name, region) values
  ('partner-knife', '칼 연마 협력업체', '미정')
on conflict (id) do nothing;
