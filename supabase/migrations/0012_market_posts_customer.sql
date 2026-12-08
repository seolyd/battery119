-- 단지 당근: 주민이 직접 링크를 올린다 (2026-12-08)
-- 누가 올렸는지 남겨서, 내 글 지우기·하루 올리기 제한·중복 확인에 쓴다.

alter table market_posts add column if not exists customer_id uuid references customers (id) on delete set null;
create index if not exists market_posts_customer on market_posts (customer_id, created_at desc);
