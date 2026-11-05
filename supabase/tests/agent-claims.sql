-- Exercise the real gateway without retaining fixture accounts or claims.
begin;
insert into auth.users(id,email,raw_user_meta_data) values
('10000000-0000-4000-8000-000000000099','claims-fixture@example.invalid','{}');
insert into private.agent_tokens(user_id,label,token_hash) values
('10000000-0000-4000-8000-000000000099','claims fixture','claims-fixture-hash');
insert into public.briefs(id,user_id,text) values
('30000000-0000-4000-8000-000000000091','10000000-0000-4000-8000-000000000099','first'),
('30000000-0000-4000-8000-000000000092','10000000-0000-4000-8000-000000000099','second'),
('30000000-0000-4000-8000-000000000093','10000000-0000-4000-8000-000000000099','third');
set local role service_role;
do $$
declare bid uuid;
begin
  foreach bid in array array[
    '30000000-0000-4000-8000-000000000091'::uuid,
    '30000000-0000-4000-8000-000000000092'::uuid,
    '30000000-0000-4000-8000-000000000093'::uuid
  ] loop
    perform public.agent_execute('claims-fixture-hash','worker','claim_entry',jsonb_build_object('entry',bid));
  end loop;
  if (select count(*) from public.briefs where user_id='10000000-0000-4000-8000-000000000099' and state='doing' and agent='worker') <> 3 then
    raise exception 'multiple claims were not retained';
  end if;
  begin
    perform public.agent_execute('claims-fixture-hash','other-worker','claim_entry','{"entry":"30000000-0000-4000-8000-000000000091"}');
    raise exception 'another worker stole the claim';
  exception when raise_exception then
    if sqlerrm <> 'brief unavailable to claim' then raise; end if;
  end;
  begin
    perform public.agent_execute('claims-fixture-hash','other-worker','finish_entry','{"entry":"30000000-0000-4000-8000-000000000091","outcome":"done","note":"invalid"}');
    raise exception 'another worker finished the claim';
  exception when raise_exception then
    if sqlerrm <> 'claim this brief first; another agent may hold it' then raise; end if;
  end;
  perform public.agent_execute('claims-fixture-hash','worker','finish_entry','{"entry":"30000000-0000-4000-8000-000000000091","outcome":"done","note":"verified"}');
  perform public.agent_execute('claims-fixture-hash','worker','unclaim_entry','{"entry":"30000000-0000-4000-8000-000000000092"}');
  if (select state from public.briefs where id='30000000-0000-4000-8000-000000000093') <> 'doing' then
    raise exception 'settling one claim affected another';
  end if;
end;
$$;
reset role;
set constraints all immediate;
rollback;
