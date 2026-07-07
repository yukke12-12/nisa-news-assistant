-- Storageバケット（05: 全バケット非公開、署名付きURLのみ）と Realtime 設定。
-- storage / realtime スキーマは Supabase 環境にのみ存在するため、
-- 素のPostgres（ローカルRLSテスト・CI）でも流せるように存在チェックで囲む。

do $$
begin
  if exists (select 1 from information_schema.tables
             where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public)
    values
      ('illustrations', 'illustrations', false),
      ('exports', 'exports', false),
      ('assets', 'assets', false)
    on conflict (id) do nothing;
    -- storage.objects へのポリシーは作らない：
    -- 全アクセスをEdge Functions（service role）＋署名付きURL経由に限定する
  end if;
end;
$$;

-- S-05 プログレッシブ表示用：pages の更新をRealtimeで配信
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public' and tablename = 'pages'
    ) then
      alter publication supabase_realtime add table public.pages;
    end if;
  end if;
end;
$$;
