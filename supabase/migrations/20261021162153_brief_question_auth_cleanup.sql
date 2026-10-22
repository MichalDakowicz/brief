begin;
create or replace function private.sync_question_state() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare target uuid;
begin
  -- GoTrue can remove account children as top-level statements, not only FK
  -- cascades. Its managed role has no app-data privileges and needs no state
  -- recalculation for a brief that is being removed with the account.
  if tg_op = 'DELETE' and (pg_trigger_depth() > 1 or current_user = 'supabase_auth_admin') then return old; end if;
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
