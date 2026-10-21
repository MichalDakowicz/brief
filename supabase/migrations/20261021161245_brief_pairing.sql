begin;
alter table public.pcs add column paired_at timestamptz;
create table private.pc_pairing (
  pc_id uuid primary key references public.pcs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);
alter table private.pc_pairing enable row level security;
create index pc_pairing_owner on private.pc_pairing(user_id, code_hash);

create function public.create_pc_pairing(p_pc_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare code text := ''; random_text text; letters text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i integer;
begin
  if auth.uid() is null or not exists(select 1 from public.pcs where id = p_pc_id and user_id = auth.uid()) then
    raise exception 'pc not available';
  end if;
  random_text := replace(gen_random_uuid()::text, '-', '');
  for i in 0..5 loop
    code := code || substr(letters, (('x' || substr(random_text, i * 2 + 1, 2))::bit(8)::int % 32) + 1, 1);
  end loop;
  insert into private.pc_pairing(pc_id,user_id,code_hash,expires_at)
  values(p_pc_id,auth.uid(),encode(sha256(convert_to(code,'UTF8')),'hex'),now()+interval '5 minutes')
  on conflict(pc_id) do update set code_hash=excluded.code_hash,expires_at=excluded.expires_at,used_at=null;
  return jsonb_build_object('code',code,'expires_at',now()+interval '5 minutes','qr','brief://pair?code='||code);
end;
$$;
revoke all on function public.create_pc_pairing(uuid) from public, anon;
grant execute on function public.create_pc_pairing(uuid) to authenticated;

create function public.pair_pc(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'sign in required'; end if;
  if p_code !~ '^[A-Z2-9]{6}$' then raise exception 'this code has expired or is not valid'; end if;
  update private.pc_pairing set used_at=now()
  where user_id=auth.uid() and code_hash=encode(sha256(convert_to(upper(p_code),'UTF8')),'hex') and used_at is null and expires_at>now()
  returning pc_id into target;
  if target is null then raise exception 'this code has expired or is not valid'; end if;
  update public.pcs set paired_at=now() where id=target and user_id=auth.uid();
  insert into public.user_settings(user_id,selected_pc_id) values(auth.uid(),target)
  on conflict(user_id) do update set selected_pc_id=excluded.selected_pc_id;
  return target;
end;
$$;
revoke all on function public.pair_pc(text) from public, anon;
grant execute on function public.pair_pc(text) to authenticated;
notify pgrst, 'reload schema';
commit;
