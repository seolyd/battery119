-- 견적 문의 (2026-12-09)
-- 주민이 아파트 상가 업체에 받고 싶은 시공·수리 견적을 남기면, 운영자가 업체에 물어보고 받은 답변을 replies 에 올린다.
-- replies: [{"vendor":"업체 이름","price":"35만 원","note":"내용","at":"2026-12-09T..."}]

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  dong text not null,
  ho text not null,
  phone text,
  category text not null,
  body text not null default '',
  wish text,
  share_contact boolean not null default false,
  status text not null default 'open' check (status in ('open', 'asking', 'answered', 'closed')),
  replies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists quotes_created on quotes (created_at desc);
create index if not exists quotes_customer on quotes (customer_id);

alter table quotes enable row level security;

-- 앱 서버만 읽고 쓴다 (0002와 같은 원칙)
grant select, insert, update, delete on quotes to service_role;
