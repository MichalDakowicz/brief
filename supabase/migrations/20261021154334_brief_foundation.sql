begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.shelves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique(user_id, id)
);
create index shelves_owner_order on public.shelves(user_id, position);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  shelf_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 120),
  repo_path text,
  position integer not null default 0,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  unique(user_id, id),
  foreign key(user_id, shelf_id) references public.shelves(user_id, id) on delete cascade
);
create index folders_shelf on public.folders(user_id, shelf_id, position);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  shelf_id uuid not null,
  folder_id uuid,
  name text not null check (length(trim(name)) between 1 and 120),
  repo_path text,
  repo_url text,
  icon text not null default 'terminal',
  color text not null default '#A3E635' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  position integer not null default 0,
  pinned boolean not null default false,
  view text not null default 'state' check (view in ('state','kind','days')),
  folded_sections text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique(user_id, id),
  foreign key(user_id, shelf_id) references public.shelves(user_id, id) on delete cascade,
  foreign key(user_id, folder_id) references public.folders(user_id, id) on delete set null (folder_id)
);
create index projects_shelf on public.projects(user_id, shelf_id, pinned desc, position);
create index projects_folder on public.projects(user_id, folder_id);

create table public.briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid,
  text text not null check (length(trim(text)) between 1 and 20000),
  kind text not null default 'idea' check (kind in ('glitch','removal','idea','question','research','copy','design')),
  state text not null default 'open' check (state in ('open','doing','blocked','done','parked')),
  importance text not null default 'normal' check (importance in ('low','normal','high')),
  position integer not null default 0,
  archived boolean not null default false,
  agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, id),
  foreign key(user_id, project_id) references public.projects(user_id, id) on delete set null (project_id)
);
create index briefs_lately on public.briefs(user_id, created_at desc);
create index briefs_project on public.briefs(user_id, project_id, state, position);
create index briefs_unfiled on public.briefs(user_id, created_at desc) where project_id is null and not archived;
create index briefs_waiting on public.briefs(user_id, updated_at desc) where state = 'blocked' and not archived;
create index briefs_search on public.briefs using gin(to_tsvector('simple', text));

create table public.brief_lines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brief_id uuid not null,
  text text not null check (length(trim(text)) between 1 and 20000),
  source text not null default 'user' check (source in ('user','agent')),
  agent text,
  created_at timestamptz not null default now(),
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade
);
create index brief_lines_parent on public.brief_lines(user_id, brief_id, created_at);
create index brief_lines_search on public.brief_lines using gin(to_tsvector('simple', text));

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brief_id uuid not null,
  question text not null check (length(trim(question)) between 1 and 20000),
  options text[] not null default '{}' check (cardinality(options) <= 8),
  answer_picks text[],
  answer_note text,
  answered_at timestamptz,
  answered_via text check (answered_via in ('app','chat')),
  dismissed_at timestamptz,
  agent text,
  created_at timestamptz not null default now(),
  check (not (answered_at is not null and dismissed_at is not null)),
  check (answer_picks is null or answer_picks <@ options),
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade
);
create index questions_parent on public.questions(user_id, brief_id, created_at);
create index questions_waiting on public.questions(user_id, brief_id) where answered_at is null and dismissed_at is null;

create table public.brief_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brief_id uuid not null,
  ref text not null check (length(trim(ref)) between 1 and 4000),
  label text,
  created_at timestamptz not null default now(),
  unique(user_id, brief_id, ref),
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade
);
create index brief_docs_parent on public.brief_docs(user_id, brief_id);

create table public.brief_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brief_id uuid not null,
  action text not null,
  before_value jsonb,
  after_value jsonb,
  created_at timestamptz not null default now(),
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade
);
create index brief_history_parent on public.brief_history(user_id, brief_id, created_at);

create function private.bootstrap_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name) values(new.id, coalesce(new.raw_user_meta_data->>'name',''));
  insert into public.shelves(user_id, name) values(new.id, 'apps');
  return new;
end;
$$;
revoke all on function private.bootstrap_account() from public;
create trigger bootstrap_account after insert on auth.users for each row execute function private.bootstrap_account();

create function private.record_brief_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.brief_history(user_id, brief_id, action, after_value)
    values(new.user_id, new.id, 'created', to_jsonb(new));
  else
    new.updated_at = now();
    if (to_jsonb(old) - 'updated_at') is distinct from (to_jsonb(new) - 'updated_at') then
      insert into public.brief_history(user_id, brief_id, action, before_value, after_value)
      values(new.user_id, new.id, 'changed', to_jsonb(old), to_jsonb(new));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.record_brief_change() from public;
create trigger brief_change before insert or update on public.briefs for each row execute function private.record_brief_change();
-- Creation history needs the parent row to exist before enforcing its FK.
alter table public.brief_history drop constraint brief_history_user_id_brief_id_fkey;
alter table public.brief_history add foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade deferrable initially deferred;

create function private.sync_question_state() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare target uuid;
begin
  target := coalesce(new.brief_id, old.brief_id);
  -- Serialize answers on the same brief so the final answer always unblocks it.
  perform 1 from public.briefs where id = target for update;
  update public.briefs set state = case when exists (
    select 1 from public.questions where brief_id = target and answered_at is null and dismissed_at is null
  ) then 'blocked' else 'open' end, agent = null where id = target;
  return coalesce(new, old);
end;
$$;
revoke all on function private.sync_question_state() from public;
create trigger question_state after insert or update or delete on public.questions for each row execute function private.sync_question_state();

do $$
declare tbl text;
begin
  foreach tbl in array array['shelves','folders','projects','briefs','brief_lines','questions','brief_docs'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('create policy owner on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', tbl);
    execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
    execute format('grant all on public.%I to service_role', tbl);
    execute format('alter publication supabase_realtime add table public.%I', tbl);
  end loop;
end;
$$;
alter table public.profiles enable row level security;
create policy owner on public.profiles for all to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.brief_history enable row level security;
create policy owner_read on public.brief_history for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.brief_history to authenticated;
grant all on public.brief_history to service_role;
notify pgrst, 'reload schema';
commit;
