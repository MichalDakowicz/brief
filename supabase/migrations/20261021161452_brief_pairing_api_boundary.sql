begin;
alter function public.create_pc_pairing(uuid) set schema private;
alter function public.pair_pc(text) set schema private;
grant usage on schema private to authenticated;
create function public.create_pc_pairing(p_pc_id uuid) returns jsonb
language sql security invoker set search_path = '' as $$ select private.create_pc_pairing(p_pc_id) $$;
create function public.pair_pc(p_code text) returns uuid
language sql security invoker set search_path = '' as $$ select private.pair_pc(p_code) $$;
revoke all on function public.create_pc_pairing(uuid), public.pair_pc(text) from public, anon;
grant execute on function public.create_pc_pairing(uuid), public.pair_pc(text) to authenticated;
notify pgrst, 'reload schema';
commit;
