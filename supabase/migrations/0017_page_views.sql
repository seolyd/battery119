-- 방문 기록 (2026-12-14): 관리자 '오늘 방문' 화면용. 개인 정보는 남기지 않는다.
-- vid: 브라우저마다 만든 무작위 번호 / path: 화면 주소(번호·코드는 가림) / ref: 들어온 사이트 이름
create table if not exists page_views (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 120),
  vid text not null check (vid ~ '^[a-zA-Z0-9]{8,32}$'),
  ref text check (ref is null or char_length(ref) <= 60),
  device text not null check (device in ('mobile', 'pc', 'app')),
  member boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists page_views_created on page_views (created_at desc);

alter table page_views enable row level security;
grant select, insert, delete on page_views to service_role;
