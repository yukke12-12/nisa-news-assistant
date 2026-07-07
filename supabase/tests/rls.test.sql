-- RLSテスト — Phase 1 DoD「RLSテスト緑」の実体。
-- 実行方法: scripts/test-db.sh（素のPostgres + scripts/db/auth_stub.sql + migrations 適用済み前提）
-- 失敗時は RAISE EXCEPTION で非0終了する。
--
-- 観点:
--   1. 自分の行だけ見える（child_profiles / books / pages）
--   2. 他人のuser_idでのINSERT・他人の行のUPDATEが拒否される
--   3. quotas は参照のみ（クライアントによる改ざん不可）
--   4. assets は認証ユーザー読み取り専用
--   5. anon には何も見えない

\set ON_ERROR_STOP on

begin;

-- ---- フィクスチャ（superuserとして投入） --------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'alice@example.com'),
  ('00000000-0000-4000-8000-0000000000b2', 'bob@example.com');

insert into public.child_profiles (id, user_id, name, age, favorites) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'はなこ', 4, '{"きょうりゅう"}'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000b2', 'たろう', 6, '{"うちゅう"}');

insert into public.books (id, user_id, child_profile_id, title, origin, page_count) values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', '10000000-0000-4000-8000-000000000001', 'はなこのぼうけん', 'ai', 8),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000b2', '10000000-0000-4000-8000-000000000002', 'たろうのうちゅう', 'ai', 8);

insert into public.pages (id, book_id, page_number, text) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 1, 'はなこは あるきだしました'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 1, 'たろうは そらをみました');

insert into public.quotas (user_id, month, generation_credits_used, limit_credits) values
  ('00000000-0000-4000-8000-0000000000a1', '2026-07', 1.0, 3.0),
  ('00000000-0000-4000-8000-0000000000b2', '2026-07', 0.0, 3.0);

-- ==========================================================================
-- alice (a1) として
-- ==========================================================================
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

do $$
declare n int;
begin
  -- 1. 自分のプロフィールだけ見える
  select count(*) into n from public.child_profiles;
  if n <> 1 then raise exception 'RLS FAIL: aliceに見えるchild_profilesは1件のはず（実際: %）', n; end if;

  -- 2. 自分のbooks/pagesだけ見える
  select count(*) into n from public.books;
  if n <> 1 then raise exception 'RLS FAIL: aliceに見えるbooksは1件のはず（実際: %）', n; end if;
  select count(*) into n from public.pages;
  if n <> 1 then raise exception 'RLS FAIL: aliceに見えるpagesは1件のはず（実際: %）', n; end if;

  -- 3. 他人（bob）のページは更新できない（0行更新になる）
  update public.pages set text = 'かきかえ'
  where id = '30000000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS FAIL: aliceがbobのページを更新できてしまった'; end if;

  -- 4. quotasは自分の行だけ見える
  select count(*) into n from public.quotas;
  if n <> 1 then raise exception 'RLS FAIL: aliceに見えるquotasは1件のはず（実際: %）', n; end if;

  -- 5. assetsは読める
  select count(*) into n from public.assets;
  if n < 0 then raise exception 'unreachable'; end if;
end;
$$;

-- 6. 他人のuser_idを騙ったINSERTは拒否される（with check違反 = SQLSTATE 42501）
do $$
begin
  begin
    insert into public.child_profiles (user_id, name, age)
    values ('00000000-0000-4000-8000-0000000000b2', 'なりすまし', 3);
    raise exception 'RLS FAIL: 他人のuser_idでchild_profilesにINSERTできてしまった';
  exception when insufficient_privilege then
    null; -- 期待どおり拒否
  end;
end;
$$;

-- 7. 他人のbookにページをぶら下げるINSERTは拒否される
do $$
begin
  begin
    insert into public.pages (book_id, page_number, text)
    values ('20000000-0000-4000-8000-000000000002', 99, 'のっとり');
    raise exception 'RLS FAIL: 他人のbookにpagesをINSERTできてしまった';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- 8. quotasの改ざん（limit引き上げ・使用量リセット）は拒否される
do $$
declare n int;
begin
  -- UPDATEポリシーが無いため0行更新になる
  update public.quotas set limit_credits = 999
  where user_id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'RLS FAIL: クライアントがquotasを改ざんできてしまった'; end if;

  begin
    insert into public.quotas (user_id, month) values ('00000000-0000-4000-8000-0000000000a1', '2026-08');
    raise exception 'RLS FAIL: クライアントがquotasにINSERTできてしまった';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- 9. assetsへの書き込みは拒否される
do $$
begin
  begin
    insert into public.assets (category, name, storage_path)
    values ('prop', 'ふせいそざい', 'assets/x.png');
    raise exception 'RLS FAIL: authenticatedがassetsにINSERTできてしまった';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- ==========================================================================
-- anon（未ログイン）として
-- ==========================================================================
reset role;
set role anon;
select set_config('request.jwt.claims', '', true);

do $$
declare n int;
begin
  begin
    select count(*) into n from public.child_profiles;
    -- SELECT権限が無ければここには来ない。権限があってもRLSで0件のこと
    if n <> 0 then raise exception 'RLS FAIL: anonにchild_profilesが見えている（%件）', n; end if;
  exception when insufficient_privilege then
    null; -- テーブル権限ごと無いのはさらに安全側でOK
  end;
end;
$$;

reset role;

-- ==========================================================================
-- service_role（Edge Functions相当）: RLSをバイパスして全行見える
-- ==========================================================================
set role service_role;

do $$
declare n int;
begin
  select count(*) into n from public.books;
  if n <> 2 then raise exception 'FAIL: service_roleに全booksが見えない（実際: %）', n; end if;
end;
$$;

reset role;

rollback;

\echo 'RLS tests: ALL GREEN'
