create table if not exists public.portfolio_page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  page_path text not null check (
    page_path like '/%' and page_path not like '//%' and length(page_path) <= 500
  )
);

create index if not exists portfolio_page_views_created_at_idx
  on public.portfolio_page_views (created_at desc);

create index if not exists portfolio_page_views_page_path_idx
  on public.portfolio_page_views (page_path);

create table if not exists public.contact_submissions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  message text not null check (length(message) between 1 and 5000)
);

alter table public.portfolio_page_views enable row level security;
alter table public.contact_submissions enable row level security;

revoke all on table public.portfolio_page_views from anon, authenticated;
revoke all on table public.contact_submissions from anon, authenticated;
revoke all on sequence public.portfolio_page_views_id_seq from anon, authenticated;
revoke all on sequence public.contact_submissions_id_seq from anon, authenticated;

grant all on table public.portfolio_page_views to service_role;
grant all on table public.contact_submissions to service_role;
grant usage, select on sequence public.portfolio_page_views_id_seq to service_role;
grant usage, select on sequence public.contact_submissions_id_seq to service_role;
