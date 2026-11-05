begin;

set local lock_timeout = '5s';

alter table public.projects
  add column overview text,
  add constraint projects_overview_length check (char_length(overview) <= 280);

notify pgrst, 'reload schema';

commit;
