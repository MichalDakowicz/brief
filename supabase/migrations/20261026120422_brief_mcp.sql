begin;
-- Tokens and replay records never enter the Data API or either app's offline cache.
create table private.agent_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 80),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index agent_tokens_owner on private.agent_tokens(user_id, created_at);
alter table private.agent_tokens enable row level security;
create table private.agent_requests (
  token_id uuid not null references private.agent_tokens(id) on delete cascade,
  request_id uuid not null,
  payload jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key(token_id, request_id)
);
alter table private.agent_requests enable row level security;
revoke all on private.agent_tokens, private.agent_requests from public, anon, authenticated;

create function private.manage_agent_tokens(p_action text, p_label text default null, p_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare owner uuid := auth.uid(); secret text; result jsonb;
begin
  if owner is null then raise exception 'sign in required' using errcode = '28000'; end if;
  if p_action = 'list' then
    select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' - 'token_hash' order by t.created_at desc),'[]') into result
    from private.agent_tokens t where user_id = owner;
  elsif p_action = 'mint' then
    -- Two random UUIDs provide 244 random bits; only SHA-256 is retained.
    secret := 'brf_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into private.agent_tokens(user_id,label,token_hash)
    values(owner,trim(p_label),encode(sha256(convert_to(secret,'UTF8')),'hex'))
    returning (to_jsonb(agent_tokens) - 'user_id' - 'token_hash') || jsonb_build_object('token',secret) into result;
  elsif p_action = 'revoke' then
    update private.agent_tokens set revoked_at = coalesce(revoked_at,now()) where id = p_id and user_id = owner;
    if not found then raise exception 'token not found'; end if;
    result := jsonb_build_object('revoked',p_id);
  else raise exception 'unknown action'; end if;
  return result;
end;
$$;
revoke all on function private.manage_agent_tokens(text,text,uuid) from public, anon;
grant execute on function private.manage_agent_tokens(text,text,uuid) to authenticated;
create function public.list_agent_tokens() returns jsonb language sql security invoker set search_path = ''
as $$ select private.manage_agent_tokens('list'); $$;
create function public.mint_agent_token(p_label text) returns jsonb language sql security invoker set search_path = ''
as $$ select private.manage_agent_tokens('mint',p_label); $$;
create function public.revoke_agent_token(p_id uuid) returns jsonb language sql security invoker set search_path = ''
as $$ select private.manage_agent_tokens('revoke',null,p_id); $$;
revoke all on function public.list_agent_tokens(), public.mint_agent_token(text), public.revoke_agent_token(uuid) from public, anon;
grant execute on function public.list_agent_tokens(), public.mint_agent_token(text), public.revoke_agent_token(uuid) to authenticated;

-- One constrained gateway: owner comes from the token, never from request input.
-- Every write is a single transaction; row locks serialize claims and answers.
create function private.agent_execute(p_hash text, p_agent text, p_action text, p_args jsonb, p_request_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  tok private.agent_tokens; target public.briefs; q public.questions;
  owner uuid; bid uuid; pid uuid; sid uuid; result jsonb; prior private.agent_requests;
  payload jsonb := jsonb_build_object('agent',p_agent,'action',p_action,'args',p_args);
  note text; ids uuid[];
begin
  select * into tok from private.agent_tokens where token_hash = p_hash for update;
  if not found or tok.revoked_at is not null then raise exception 'invalid or revoked agent token' using errcode='28000'; end if;
  owner := tok.user_id;
  if length(trim(p_agent)) not between 1 and 40 then raise exception 'invalid agent name'; end if;
  update private.agent_tokens set last_used_at = now() where id = tok.id;
  if p_action = 'authenticate' then return jsonb_build_object('authenticated',true); end if;
  if p_request_id is not null then
    select * into prior from private.agent_requests where token_id = tok.id and request_id = p_request_id;
    if found then
      if prior.payload <> payload then raise exception 'request id reused with different input'; end if;
      return prior.result;
    end if;
  end if;
  if p_action = 'snapshot' then
    result := jsonb_build_object(
      'shelves',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by position,id),'[]') from public.shelves t where user_id=owner),
      'projects',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by position,id),'[]') from public.projects t where user_id=owner),
      'briefs',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at desc,id),'[]') from public.briefs t where user_id=owner),
      'brief_lines',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at,position,id),'[]') from public.brief_lines t where user_id=owner),
      'questions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at,id),'[]') from public.questions t where user_id=owner),
      'brief_docs',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]') from public.brief_docs t where user_id=owner),
      'attachments',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'-'storage_path'),'[]') from public.attachments t where user_id=owner and brief_id is not null),
      'recipes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]') from public.recipes t where user_id=owner),
      'rules',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]') from public.rules t where user_id=owner),
      'phone',(select preferences->'agentPhoneTesting' from public.user_settings where user_id=owner)
    );
    return result;
  end if;
  if p_action = 'picture' then
    select to_jsonb(t) into result from public.attachments t
    where user_id=owner and brief_id=(p_args->>'brief')::uuid and id=(p_args->>'picture')::uuid
      and storage_path like owner::text || '/%' and mime_type in ('image/png','image/jpeg','image/webp','image/gif');
    if result is null then raise exception 'picture not found'; end if;
    return result;
  end if;
  if p_action in ('create_shelf','rename_shelf','create_project','rename_project','move_project','link_repo') then
    if p_args ? 'shelf' then
      sid := (p_args->>'shelf')::uuid;
      perform 1 from public.shelves where user_id=owner and id=sid;
      if not found then raise exception 'shelf not found'; end if;
    end if;
    if p_args ? 'project' then
      pid := (p_args->>'project')::uuid;
      perform 1 from public.projects where user_id=owner and id=pid for update;
      if not found then raise exception 'project not found'; end if;
    end if;
    case p_action
      when 'create_shelf' then
        insert into public.shelves(user_id,name,position) values(owner,p_args->>'name',(select coalesce(max(position),-1)+1 from public.shelves where user_id=owner)) returning to_jsonb(shelves)-'user_id' into result;
      when 'rename_shelf' then
        update public.shelves set name=p_args->>'name' where id=sid and user_id=owner returning to_jsonb(shelves)-'user_id' into result;
      when 'create_project' then
        insert into public.projects(user_id,shelf_id,name,repo_path,repo_url,position)
        values(owner,sid,p_args->>'name',p_args->>'repo_path',p_args->>'repo_url',(select coalesce(max(position),-1)+1 from public.projects where user_id=owner and shelf_id=sid)) returning to_jsonb(projects)-'user_id' into result;
      when 'rename_project' then
        update public.projects set name=p_args->>'name' where id=pid and user_id=owner returning to_jsonb(projects)-'user_id' into result;
      when 'move_project' then
        update public.projects set shelf_id=sid,folder_id=null,position=(select coalesce(max(position),-1)+1 from public.projects where user_id=owner and shelf_id=sid) where id=pid and user_id=owner returning to_jsonb(projects)-'user_id' into result;
      when 'link_repo' then
        if not (p_args ? 'repo_path' or p_args ? 'repo_url') then raise exception 'repo path or url required'; end if;
        update public.projects set repo_path=case when p_args ? 'repo_path' then p_args->>'repo_path' else repo_path end,
          repo_url=case when p_args ? 'repo_url' then p_args->>'repo_url' else repo_url end
        where id=pid and user_id=owner returning to_jsonb(projects)-'user_id' into result;
    end case;
  elsif p_action = 'create_entry' then
    insert into public.briefs(user_id,project_id,text,kind)
    values(owner,(p_args->>'project')::uuid,p_args->>'text',p_args->>'kind') returning to_jsonb(briefs)-'user_id' into result;
  else
    bid := (p_args->>'entry')::uuid;
    select * into target from public.briefs where user_id=owner and id=bid for update;
    if not found then raise exception 'brief not found'; end if;
    if p_args ? 'expected_updated_at' and (p_args->>'expected_updated_at')::timestamptz <> target.updated_at then raise exception 'stale version'; end if;
    if p_action = 'claim_entry' then
      if target.state <> 'open' or target.archived then raise exception 'brief unavailable to claim'; end if;
      -- Serializes separate tokens claiming on behalf of the same agent.
      perform pg_advisory_xact_lock(hashtextextended(owner::text || ':' || p_agent,0));
      if exists(select 1 from public.briefs where user_id=owner and state='doing' and agent=p_agent) then raise exception 'finish or unclaim your current brief first'; end if;
      update public.briefs set state='doing',agent=p_agent where id=bid and user_id=owner;
    elsif p_action in ('append_line','ask','finish_entry','unclaim_entry') then
      if target.state <> 'doing' or target.agent is distinct from p_agent or target.archived then raise exception 'claim this brief first; another agent may hold it'; end if;
      if p_action = 'ask' then
        insert into public.questions(user_id,brief_id,question,options,agent)
        values(owner,bid,p_args->>'question',array(select jsonb_array_elements_text(coalesce(p_args->'options','[]'))),p_agent);
      else
        note := case when p_action='append_line' then p_args->>'text' else p_args->>'note' end;
        if note is not null and length(trim(note))>0 then
          insert into public.brief_lines(user_id,brief_id,text,source,agent) values(owner,bid,note,'agent',p_agent);
        end if;
        if p_action='finish_entry' then
          if p_args->>'outcome' not in ('done','dropped','parked') then raise exception 'invalid outcome'; end if;
          update public.briefs set state=case when p_args->>'outcome'='dropped' then 'parked' else p_args->>'outcome' end,agent=null where user_id=owner and id=bid;
        elsif p_action='unclaim_entry' then
          update public.briefs set state='open',agent=null where user_id=owner and id=bid;
        end if;
      end if;
    elsif p_action='answer_question' then
      select array_agg(id) into ids from public.questions where user_id=owner and brief_id=bid and answered_at is null and dismissed_at is null
        and (not (p_args ? 'question') or id=(p_args->>'question')::uuid);
      if coalesce(cardinality(ids),0)<>1 then raise exception 'choose exactly one unresolved question'; end if;
      select * into q from public.questions where id=ids[1] and user_id=owner for update;
      if not (p_args ? 'answer' or p_args ? 'note' or jsonb_array_length(coalesce(p_args->'picks','[]'))>0) then raise exception 'answer required'; end if;
      update public.questions set answer_picks=array(select jsonb_array_elements_text(coalesce(p_args->'picks','[]'))),
        answer_note=coalesce(p_args->>'note',p_args->>'answer'),answered_at=now(),answered_via='chat' where id=q.id and user_id=owner;
    elsif p_action in ('archive_entry','reopen_entry') then
      if target.state='doing' and target.agent is distinct from p_agent then raise exception 'another agent holds this brief'; end if;
      if p_action='reopen_entry' and not (target.archived or target.state in ('done','parked')) then raise exception 'only settled or archived briefs can reopen'; end if;
      insert into public.brief_lines(user_id,brief_id,text,source,agent) values(owner,bid,p_args->>'reason','agent',p_agent);
      update public.briefs set archived=(p_action='archive_entry'),
        state=case when p_action='reopen_entry' or state='doing' then 'open' else state end,
        agent=case when p_action='reopen_entry' or state='doing' then null else agent end where id=bid and user_id=owner;
    elsif p_action='add_doc' then
      insert into public.brief_docs(user_id,brief_id,ref,label) values(owner,bid,p_args->>'ref',p_args->>'label')
      on conflict(user_id,brief_id,ref) do nothing;
      select to_jsonb(t)-'user_id' into result from public.brief_docs t where user_id=owner and brief_id=bid and ref=p_args->>'ref';
    else raise exception 'unsupported action'; end if;
    if result is null then select to_jsonb(t)-'user_id' into result from public.briefs t where id=bid and user_id=owner; end if;
  end if;
  if p_request_id is not null then insert into private.agent_requests(token_id,request_id,payload,result) values(tok.id,p_request_id,payload,result); end if;
  return result;
end;
$$;
revoke all on function private.agent_execute(text,text,text,jsonb,uuid) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.agent_execute(text,text,text,jsonb,uuid) to service_role;
create function public.agent_execute(p_hash text,p_agent text,p_action text,p_args jsonb default '{}',p_request_id uuid default null)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.agent_execute(p_hash,p_agent,p_action,p_args,p_request_id); $$;
revoke all on function public.agent_execute(text,text,text,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.agent_execute(text,text,text,jsonb,uuid) to service_role;
notify pgrst,'reload schema';
commit;
