-- Run in a dedicated Supabase project's SQL Editor.
create table if not exists public.blog_demo_posts (
  id bigint generated always as identity primary key,
  workspace text not null check (workspace ~ '^[0-9a-f]{64}$'),
  title text not null check (char_length(title) between 1 and 150),
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now()
);
create index if not exists blog_demo_posts_workspace_idx on public.blog_demo_posts(workspace, id);
alter table public.blog_demo_posts enable row level security;
revoke all on table public.blog_demo_posts from anon, authenticated;
grant select, insert, update, delete on table public.blog_demo_posts to service_role;
grant usage, select on sequence public.blog_demo_posts_id_seq to service_role;

-- Keep the public demo bounded. Serialize inserts for the quota check.
create or replace function public.blog_demo_limit() returns trigger
language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(751224398);
  if (select count(*) from public.blog_demo_posts where workspace = new.workspace) >= 30
     or (select count(*) from public.blog_demo_posts) >= 3000 then
    raise exception 'Demo post quota reached' using errcode = '23505';
  end if;
  return new;
end;
$$;
drop trigger if exists blog_demo_limit_trigger on public.blog_demo_posts;
create trigger blog_demo_limit_trigger before insert on public.blog_demo_posts
for each row execute function public.blog_demo_limit();
