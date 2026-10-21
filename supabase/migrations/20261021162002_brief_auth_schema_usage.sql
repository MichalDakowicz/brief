begin;
-- GoTrue must resolve cascading references when deleting an auth identity.
-- Schema usage grants no table read/write privileges and does not bypass RLS.
grant usage on schema public, private to supabase_auth_admin;
commit;
