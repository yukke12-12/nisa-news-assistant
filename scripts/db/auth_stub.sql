-- ローカル/CIのRLSテスト用 Supabase authスタブ。
-- 本物のSupabaseと同じ挙動を最小限再現する：
--   - auth.users テーブル
--   - request.jwt.claims の sub を返す auth.uid()（Supabase実装と同一ロジック）
--   - anon / authenticated / service_role ロール
-- 本番migrationには含めない（Supabase側には既に存在するため）。

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key,
  email text
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(
    coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      current_setting('request.jwt.claims', true)::jsonb ->> 'sub'
    ),
    ''
  )::uuid;
$$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end;
$$;

grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

-- 本番Supabaseのデフォルト権限を再現：
-- テーブル権限は3ロールに付与され、行の保護はRLSが担う
alter default privileges in schema public
  grant all privileges on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all privileges on sequences to anon, authenticated, service_role;
