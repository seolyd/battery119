-- 단지 당근: 당근에 실제로 올린 날짜, 관리자 상태 확인 (2026-12-09)
-- posted_at: 당근에 글을 올린 시각 (주민 화면에 이 시각을 보여 준다)
-- checked_at: 관리자가 [당근에서 상태 확인]으로 마지막에 확인한 시각
-- gone: 당근에서 글이 지워졌다 (주민 화면에서 숨긴다)

alter table market_posts add column if not exists posted_at timestamptz;
alter table market_posts add column if not exists checked_at timestamptz;
alter table market_posts add column if not exists gone boolean not null default false;
