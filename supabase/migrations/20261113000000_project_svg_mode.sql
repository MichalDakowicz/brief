begin;

set local lock_timeout = '5s';

alter table public.projects
  add column art_monochrome boolean not null default true;

notify pgrst, 'reload schema';

commit;
