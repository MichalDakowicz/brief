-- Runs against Brief inside a transaction; all fixtures roll back.
begin;
insert into auth.users(id, email, raw_user_meta_data) values
('10000000-0000-4000-8000-000000000001','brief-fixture-one@example.invalid','{}'),
('10000000-0000-4000-8000-000000000002','brief-fixture-two@example.invalid','{}');
insert into public.projects(id,user_id,shelf_id,name)
select '20000000-0000-4000-8000-000000000002',user_id,id,'other account'
from public.shelves where user_id='10000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
do $$
begin
  if (select count(*) from public.profiles) <> 1 then raise exception 'profile isolation failed'; end if;
  if exists(select 1 from public.projects) then raise exception 'project isolation failed'; end if;
  begin
    insert into public.briefs(id,text,project_id) values('30000000-0000-4000-8000-000000000001','wrong owner','20000000-0000-4000-8000-000000000002');
    raise exception 'cross-owner parent accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.briefs(user_id,text) values('10000000-0000-4000-8000-000000000002','spoofed');
    raise exception 'cross-owner insert accepted';
  exception when insufficient_privilege then null;
  end;
end;
$$;
insert into public.projects(id,shelf_id,name)
select '20000000-0000-4000-8000-000000000001',id,'my project' from public.shelves;
insert into public.briefs(id,text,project_id) values('30000000-0000-4000-8000-000000000001','first words','20000000-0000-4000-8000-000000000001');
update public.briefs set text='new words' where id='30000000-0000-4000-8000-000000000001';
insert into public.brief_lines(brief_id,text) values('30000000-0000-4000-8000-000000000001','a note');
insert into public.questions(id,brief_id,question,options) values
('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','which?','{first,second}'),
('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','another?','{}');
do $$ begin
  if (select state from public.briefs limit 1) <> 'blocked' then raise exception 'question did not block'; end if;
  if (select count(*) from public.brief_history) < 2 then raise exception 'history missing'; end if;
  begin
    update public.questions set answer_picks='{unknown}',answered_at=now() where id='40000000-0000-4000-8000-000000000001';
    raise exception 'invalid option accepted';
  exception when check_violation then null; end;
end; $$;
update public.questions set answer_picks='{first}',answer_note='because',answered_at=now(),answered_via='app' where id='40000000-0000-4000-8000-000000000001';
do $$ begin if (select state from public.briefs limit 1) <> 'blocked' then raise exception 'unblocked before final answer'; end if; end; $$;
update public.questions set dismissed_at=now() where id='40000000-0000-4000-8000-000000000002';
do $$ begin if (select state from public.briefs limit 1) <> 'open' then raise exception 'final answer did not unblock'; end if; end; $$;
delete from public.projects where id='20000000-0000-4000-8000-000000000001';
do $$ begin
  if (select project_id from public.briefs limit 1) is not null then raise exception 'project delete did not unfile'; end if;
  if (select count(*) from public.brief_lines) <> 1 then raise exception 'project delete lost notes'; end if;
end; $$;
insert into public.chats(id,folder_path,agent) values('50000000-0000-4000-8000-000000000001','/fixture','claude');
insert into public.chat_messages(chat_id,role,text) values('50000000-0000-4000-8000-000000000001','user','test');
do $$ begin
  begin
    update public.chats set agent='codex' where id='50000000-0000-4000-8000-000000000001';
    raise exception 'chat agent changed';
  exception when raise_exception then
    if sqlerrm <> 'a chat keeps its agent' then raise; end if;
  end;
end; $$;
reset role;
set constraints all immediate;
rollback;
