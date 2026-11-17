param([Parameter(Mandatory = $true)][string]$Migration)
$ErrorActionPreference = 'Stop'
$briefRoot = Split-Path $PSScriptRoot -Parent
$briefDirectory = [IO.Path]::GetFullPath((Join-Path $briefRoot 'supabase/migrations')) + [IO.Path]::DirectorySeparatorChar
$briefFile = (Resolve-Path -LiteralPath $Migration).Path
if (-not $briefFile.StartsWith($briefDirectory, [StringComparison]::OrdinalIgnoreCase)) { throw 'migration must be inside this repository' }
if ([IO.Path]::GetFileName($briefFile) -notmatch '^(\d{14})_([a-z0-9_]+)\.sql$') { throw 'invalid migration filename' }
$briefVersion = $Matches[1]
$briefName = $Matches[2]
$briefSql = [IO.File]::ReadAllText($briefFile)
if ($briefSql -notmatch '(?is)^\s*begin;.*commit;\s*$') { throw 'expected a reviewed single-transaction migration' }
$briefBody = $briefSql -replace '(?is)^\s*begin;\s*', '' -replace '(?is)\s*commit;\s*$', ''
$briefLiteral = "'" + $briefSql.Replace("'", "''") + "'"
$briefApply = @'
begin;
set local lock_timeout = '5s';
do $guard$ begin
  if not exists (select 1 from public.projects where id = '08807b2a-8bac-41e2-a2ca-637e9409c10b' and name = 'brief') then
    raise exception 'expected Brief database identity is missing';
  end if;
end $guard$;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text primary key,
  statements text[],
  name text
);
revoke all on schema supabase_migrations from public;
revoke all on supabase_migrations.schema_migrations from public, anon, authenticated;
do $guard$ begin
  if exists (select 1 from supabase_migrations.schema_migrations where version = '__VERSION__') then
    raise exception 'migration already recorded; inspect its history before retrying';
  end if;
end $guard$;
__BODY__
insert into supabase_migrations.schema_migrations(version, name, statements)
values ('__VERSION__', '__NAME__', array[__LITERAL__]);
commit;
'@
$briefApply = $briefApply.Replace('__VERSION__', $briefVersion).Replace('__NAME__', $briefName).Replace('__BODY__', $briefBody).Replace('__LITERAL__', $briefLiteral)
$briefApply | ssh -o BatchMode=yes -o ConnectTimeout=10 home-server 'docker exec -i sb-brief-db psql -U supabase_admin -d postgres -X -v ON_ERROR_STOP=1'
if ($LASTEXITCODE -ne 0) { throw 'Brief server migration failed; transaction was not committed' }
