-- 단지 당근: 파크리오 이웃의 당근 게시글 링크 모음 (2026-12-08)
-- 주민이 문의하기로 보낸 링크를 관리자가 검수한 뒤 올린다. 글 내용은 당근에 있고, 앱은 링크와 미리보기만 보여 준다.

create table if not exists market_posts (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  title text not null default '',
  price integer,
  place text,
  image_url text,
  status text not null default 'selling' check (status in ('selling', 'reserved', 'done')),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists market_posts_created on market_posts (created_at desc);

alter table market_posts enable row level security;

-- 앱 서버만 읽고 쓴다 (0002와 같은 원칙)
grant select, insert, update, delete on market_posts to service_role;

-- 첫 게시글 2개. 제목·사진은 관리자 화면에서 [당근에서 정보 불러오기]를 누르거나 직접 적는다.
insert into market_posts (url, title)
select v.url, '' from (values
  ('https://www.daangn.com/articles/1307633587'),
  ('https://www.daangn.com/articles/1300683031')
) as v(url)
where not exists (select 1 from market_posts m where m.url = v.url);
