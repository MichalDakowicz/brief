-- Intentional one-time reset of the former Drinking Buddy application in Brief.
-- Deployment tooling must verify project ref brcwbinkffupgsebwbpl first.
begin;
drop schema if exists public cascade;
create schema public authorization postgres;
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
delete from auth.users;
delete from supabase_migrations.schema_migrations;
notify pgrst, 'reload schema';
commit;
