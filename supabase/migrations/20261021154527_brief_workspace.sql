begin;
create table public.pcs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  platform text not null,
  last_seen_at timestamptz,
  agents text[] not null default '{}',
  slots integer not null default 4 check (slots between 1 and 32),
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(user_id, id)
);
create index pcs_owner on public.pcs(user_id);

create table public.trusted_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pc_id uuid not null,
  project_id uuid,
  path text not null check (length(trim(path)) > 0),
  trusted_at timestamptz not null default now(),
  unique(user_id, id),
  unique(pc_id, path),
  foreign key(user_id, pc_id) references public.pcs(user_id, id) on delete cascade,
  foreign key(user_id, project_id) references public.projects(user_id, id) on delete set null (project_id)
);
create index trusted_folders_owner_pc on public.trusted_folders(user_id, pc_id);
create index trusted_folders_project on public.trusted_folders(user_id, project_id);

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pc_id uuid,
  project_id uuid,
  folder_path text not null check (length(trim(folder_path)) > 0),
  title text not null default 'new chat',
  agent text not null check (agent in ('claude','codex','antigravity')),
  access text not null default 'edit' check (access in ('ask','edit','full')),
  model text,
  effort text,
  state text not null default 'queued' check (state in ('queued','running','needs_you','done','stopped','failed')),
  step text,
  debrief text,
  debrief_read_at timestamptz,
  worktree_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, id),
  foreign key(user_id, pc_id) references public.pcs(user_id, id) on delete set null (pc_id),
  foreign key(user_id, project_id) references public.projects(user_id, id) on delete set null (project_id)
);
create index chats_owner_updated on public.chats(user_id, updated_at desc);
create index chats_pc on public.chats(user_id, pc_id, state);
create index chats_project on public.chats(user_id, project_id);

create table public.chat_briefs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chat_id uuid not null,
  brief_id uuid not null,
  primary key(chat_id, brief_id),
  foreign key(user_id, chat_id) references public.chats(user_id, id) on delete cascade,
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade
);
create index chat_briefs_owner on public.chat_briefs(user_id, brief_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chat_id uuid not null,
  role text not null check (role in ('user','agent','tool','system')),
  text text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key(user_id, chat_id) references public.chats(user_id, id) on delete cascade
);
create index chat_messages_parent on public.chat_messages(user_id, chat_id, created_at);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chat_id uuid not null,
  command text not null,
  state text not null default 'waiting' check (state in ('waiting','allowed','denied')),
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(user_id, chat_id) references public.chats(user_id, id) on delete cascade
);
create index approvals_chat on public.approvals(user_id, chat_id);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  selected_pc_id uuid,
  default_kind text not null default 'idea' check (default_kind in ('glitch','removal','idea','question','research','copy','design')),
  kind_order text[] not null default '{glitch,removal,idea,question,research,copy,design}',
  default_agent text not null default 'claude' check (default_agent in ('claude','codex','antigravity')),
  default_access text not null default 'edit' check (default_access in ('ask','edit','full')),
  search_order text not null default 'relevance',
  preferences jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  foreign key(user_id, selected_pc_id) references public.pcs(user_id, id) on delete set null (selected_pc_id)
);
create index settings_selected_pc on public.user_settings(user_id, selected_pc_id);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('glitch','removal','idea','question','research','copy','design')),
  instruction text not null,
  updated_at timestamptz not null default now(),
  unique(user_id, kind)
);
create table public.rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid,
  text text not null,
  created_at timestamptz not null default now(),
  foreign key(user_id, project_id) references public.projects(user_id, id) on delete cascade
);
create index rules_project on public.rules(user_id, project_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brief_id uuid,
  chat_id uuid,
  storage_path text not null,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  created_at timestamptz not null default now(),
  check ((brief_id is null) <> (chat_id is null)),
  foreign key(user_id, brief_id) references public.briefs(user_id, id) on delete cascade,
  foreign key(user_id, chat_id) references public.chats(user_id, id) on delete cascade
);
create index attachments_brief on public.attachments(user_id, brief_id);
create index attachments_chat on public.attachments(user_id, chat_id);

create function private.lock_chat_agent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.agent <> old.agent and exists(select 1 from public.chat_messages where chat_id = old.id) then
    raise exception 'a chat keeps its agent';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.lock_chat_agent() from public;
create trigger chat_agent before update on public.chats for each row execute function private.lock_chat_agent();

do $$
declare tbl text;
begin
  foreach tbl in array array['pcs','trusted_folders','chats','chat_briefs','chat_messages','approvals','user_settings','recipes','rules','attachments'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('create policy owner on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', tbl);
    execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
    execute format('grant all on public.%I to service_role', tbl);
    execute format('alter publication supabase_realtime add table public.%I', tbl);
  end loop;
end;
$$;

insert into storage.buckets(id, name, public, file_size_limit)
values('brief-files', 'brief-files', false, 52428800);
create policy brief_files_owner on storage.objects for all to authenticated
using (bucket_id = 'brief-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'brief-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
notify pgrst, 'reload schema';
commit;
