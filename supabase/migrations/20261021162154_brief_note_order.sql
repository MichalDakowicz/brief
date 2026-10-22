begin;
alter table public.brief_lines add column position integer not null default 0;
create index brief_lines_order on public.brief_lines(user_id, brief_id, created_at, position);
notify pgrst, 'reload schema';
commit;
