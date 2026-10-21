begin;
create or replace function private.sync_question_state() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare target uuid;
begin
  -- FK cascades remove the parent too. Auth's managed role must not query app
  -- rows while deleting an account; a disappearing brief needs no new state.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  target := coalesce(new.brief_id, old.brief_id);
  perform 1 from public.briefs where id = target for update;
  update public.briefs set state = case when exists (
    select 1 from public.questions where brief_id = target and answered_at is null and dismissed_at is null
  ) then 'blocked' else 'open' end, agent = null where id = target;
  return coalesce(new, old);
end;
$$;
revoke all on function private.sync_question_state() from public;
commit;
