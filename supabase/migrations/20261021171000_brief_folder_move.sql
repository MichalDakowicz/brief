begin;
-- Keep folder contents together, including moves larger than one client batch.
-- The composite foreign key is deferred until this transaction completes.
create function private.move_folder_projects() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.shelf_id is distinct from old.shelf_id then
    update public.projects set shelf_id = new.shelf_id
    where user_id = new.user_id and folder_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function private.move_folder_projects() from public;
create trigger folder_move_projects after update of shelf_id on public.folders
for each row execute function private.move_folder_projects();
notify pgrst, 'reload schema';
commit;
