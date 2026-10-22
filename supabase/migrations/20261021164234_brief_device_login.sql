begin;
create table private.device_logins (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  secret_hash text not null,
  proof_hash text,
  device_name text,
  state text not null default 'ready' check(state in ('ready','waiting','approving','approved','done','denied')),
  verification_hash text,
  expires_at timestamptz not null default now()+interval '5 minutes'
);
alter table private.device_logins enable row level security;
create index device_logins_owner on private.device_logins(user_id);

create function private.device_login_command(p_action text,p_id uuid,p_values jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item private.device_logins; owner_ok boolean; proof_ok boolean;
begin
  if p_action='create' then
    if p_values->>'secret_hash' !~ '^[a-f0-9]{64}$' then raise exception 'invalid challenge'; end if;
    delete from private.device_logins where expires_at<now();
    insert into private.device_logins(id,user_id,secret_hash) values(p_id,(p_values->>'owner')::uuid,p_values->>'secret_hash') returning * into item;
    return jsonb_build_object('id',item.id,'state',item.state,'expires_at',item.expires_at);
  end if;
  select * into item from private.device_logins where id=p_id for update;
  if not found or item.expires_at<=now() then raise exception 'this code has expired or is not valid'; end if;
  owner_ok:=coalesce(item.user_id::text=p_values->>'owner',false);
  proof_ok:=coalesce(item.proof_hash=p_values->>'proof_hash',false);
  if p_action='request' then
    if item.secret_hash is distinct from p_values->>'secret_hash' or p_values->>'proof_hash' !~ '^[a-f0-9]{64}$' then raise exception 'this code has expired or is not valid'; end if;
    if item.state='ready' then
      update private.device_logins set proof_hash=p_values->>'proof_hash',device_name=left(p_values->>'device_name',80),state='waiting' where id=p_id;
    elsif not proof_ok then raise exception 'this code is already in use'; end if;
    return jsonb_build_object('state','waiting');
  elsif p_action='status' and owner_ok then
    return jsonb_build_object('state',item.state,'device_name',item.device_name,'expires_at',item.expires_at);
  elsif p_action='reserve' and owner_ok and item.state='waiting' then
    update private.device_logins set state='approving' where id=p_id;
    return jsonb_build_object('state','approving');
  elsif p_action='deliver' and owner_ok and item.state='approving' then
    if nullif(p_values->>'verification_hash','') is null then raise exception 'verification missing'; end if;
    update private.device_logins set state='approved',verification_hash=p_values->>'verification_hash' where id=p_id;
    return jsonb_build_object('state','approved');
  elsif p_action='cancel' and owner_ok then
    update private.device_logins set state='denied',verification_hash=null where id=p_id;
    return jsonb_build_object('state','denied');
  elsif p_action='poll' and proof_ok then
    return jsonb_build_object('state',item.state,'verification_hash',case when item.state='approved' then item.verification_hash else null end);
  elsif p_action='ack' and proof_ok and item.state='approved' then
    update private.device_logins set state='done',verification_hash=null where id=p_id;
    return jsonb_build_object('state','done');
  end if;
  raise exception 'this code has expired or is not valid';
end;
$$;
revoke all on function private.device_login_command(text,uuid,jsonb) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.device_login_command(text,uuid,jsonb) to service_role;
create function public.device_login_command(p_action text,p_id uuid,p_values jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select private.device_login_command(p_action,p_id,p_values) $$;
revoke all on function public.device_login_command(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.device_login_command(text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
