begin;
alter table public.chats add column stop_requested_at timestamptz;
alter table public.folders add unique(user_id, shelf_id, id);
alter table public.projects drop constraint projects_user_id_folder_id_fkey;
alter table public.projects add constraint project_folder_same_shelf foreign key(user_id,shelf_id,folder_id)
references public.folders(user_id,shelf_id,id) on delete set null(folder_id) deferrable initially deferred;

create function private.guard_brief_state() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare unresolved boolean;
begin
  select exists(select 1 from public.questions where brief_id=new.id and answered_at is null and dismissed_at is null) into unresolved;
  if unresolved and new.state <> 'blocked' then raise exception 'answer or wave off every question first'; end if;
  if not unresolved and new.state = 'blocked' then raise exception 'needs you requires an unresolved question'; end if;
  return new;
end;
$$;
revoke all on function private.guard_brief_state() from public;
create trigger guard_brief_state before insert or update of state on public.briefs for each row execute function private.guard_brief_state();

create function private.keep_question_parent() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.brief_id <> old.brief_id then raise exception 'a question stays with its brief'; end if;
  return new;
end;
$$;
revoke all on function private.keep_question_parent() from public;
create trigger question_parent before update on public.questions for each row execute function private.keep_question_parent();
notify pgrst,'reload schema';
commit;
