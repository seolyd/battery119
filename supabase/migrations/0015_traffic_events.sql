-- 유입 경로 (2026-12-10)
-- 광고·포스터 링크에 ?from=daangn 처럼 붙여 들어온 사람의 방문·가입·신청·견적 문의를 출처별로 센다.
-- 개인 정보는 넣지 않는다 (출처, 종류, 시각만).

create table if not exists traffic_events (
  id bigint generated always as identity primary key,
  source text not null check (source ~ '^[a-z0-9_-]{1,30}$'),
  kind text not null check (kind in ('visit', 'signup', 'order', 'quote')),
  created_at timestamptz not null default now()
);
create index if not exists traffic_events_created on traffic_events (created_at desc);

alter table traffic_events enable row level security;

-- 앱 서버만 읽고 쓴다 (0002와 같은 원칙)
grant select, insert, delete on traffic_events to service_role;
