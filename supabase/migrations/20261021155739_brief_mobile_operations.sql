begin;
create function public.apply_changes(p_changes jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  change jsonb; row_data jsonb; tbl text; operation text; key_name text;
  cols text; vals text; assignments text; present boolean; changed bigint;
begin
  if auth.uid() is null then raise exception 'sign in required'; end if;
  if jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) not between 1 and 100 then
    raise exception 'changes must contain 1 to 100 operations';
  end if;
  for change in select value from jsonb_array_elements(p_changes) loop
    tbl := change->>'table'; operation := change->>'verb';
    if tbl not in ('shelves','folders','projects','briefs','brief_lines','questions','brief_docs','pcs','trusted_folders','chats','chat_messages','approvals','user_settings','recipes','rules','attachments') then
      raise exception 'unsupported table';
    end if;
    key_name := case when tbl = 'user_settings' then 'user_id' else 'id' end;
    row_data := change->'row';
    if jsonb_typeof(row_data) <> 'object' or row_data->>key_name is null then raise exception 'record key required'; end if;
    if row_data ? 'user_id' and row_data->>'user_id' <> auth.uid()::text then raise exception 'wrong account'; end if;
    if exists(select 1 from jsonb_object_keys(row_data) k where not exists (
      select 1 from pg_catalog.pg_attribute a where a.attrelid = format('public.%I', tbl)::regclass and a.attname = k and a.attnum > 0 and not a.attisdropped
    )) then raise exception 'unknown field'; end if;
    if operation = 'upsert' then
      row_data := row_data || jsonb_build_object('user_id', auth.uid());
      select string_agg(format('%I', k), ', '), string_agg(format('(jsonb_populate_record(null::public.%I, $1)).%I', tbl, k), ', ')
      into cols, vals from jsonb_object_keys(row_data) k;
      execute format('insert into public.%I (%s) select %s on conflict (%I) do nothing', tbl, cols, vals, key_name) using row_data;
      execute format('select exists(select 1 from public.%I where %I = $1)', tbl, key_name) into present using (row_data->>key_name)::uuid;
      if not present then raise exception 'record not available'; end if;
    elsif operation = 'update' then
      select string_agg(format('%I = (jsonb_populate_record(null::public.%I, $1)).%I', k, tbl, k), ', ')
      into assignments from jsonb_object_keys(row_data) k where k <> key_name and k <> 'user_id';
      if assignments is null then raise exception 'no changes'; end if;
      execute format('update public.%I set %s where %I = $2', tbl, assignments, key_name) using row_data, (row_data->>key_name)::uuid;
      get diagnostics changed = row_count;
      if changed <> 1 then raise exception 'record not available'; end if;
    elsif operation = 'delete' then
      execute format('delete from public.%I where %I = $1', tbl, key_name) using (row_data->>key_name)::uuid;
    else raise exception 'unsupported operation'; end if;
  end loop;
end;
$$;
revoke all on function public.apply_changes(jsonb) from public, anon;
grant execute on function public.apply_changes(jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
