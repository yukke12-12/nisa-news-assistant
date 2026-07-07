-- RLSポリシー — 04_architecture.md「全テーブル user_id = auth.uid() を基本ポリシーに」が正。
-- 鉄則: ポリシーなしのテーブルを作らない（RLS有効・ポリシーなし＝全拒否をデフォルトにする）。

alter table public.assets enable row level security;
alter table public.child_profiles enable row level security;
alter table public.books enable row level security;
alter table public.pages enable row level security;
alter table public.page_elements enable row level security;
alter table public.quotas enable row level security;
alter table public.exports enable row level security;

-- assets: 全認証ユーザー SELECT のみ（書き込みはservice roleのみ）
create policy "assets_select_authenticated"
  on public.assets for select
  to authenticated
  using (true);

-- child_profiles: 自分の行のみ全操作
create policy "child_profiles_owner_all"
  on public.child_profiles for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- books: 自分の行のみ全操作
create policy "books_owner_all"
  on public.books for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- pages: 親bookの所有者のみ（EXISTS経由）
create policy "pages_owner_all"
  on public.pages for all
  to authenticated
  using (
    exists (
      select 1 from public.books b
      where b.id = pages.book_id and b.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.books b
      where b.id = pages.book_id and b.user_id = (select auth.uid())
    )
  );

-- page_elements: 親page→bookの所有者のみ
create policy "page_elements_owner_all"
  on public.page_elements for all
  to authenticated
  using (
    exists (
      select 1
      from public.pages p
      join public.books b on b.id = p.book_id
      where p.id = page_elements.page_id and b.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.pages p
      join public.books b on b.id = p.book_id
      where p.id = page_elements.page_id and b.user_id = (select auth.uid())
    )
  );

-- quotas: 自分の行のSELECTのみ。増減はEdge Functions（service role）経由に限定し、
-- クライアントによる limit_credits / 使用量の改ざんを防ぐ
create policy "quotas_owner_select"
  on public.quotas for select
  to authenticated
  using (user_id = (select auth.uid()));

-- exports: 自分の行のSELECTのみ。行の作成はexport-pdf（service role）が行う
create policy "exports_owner_select"
  on public.exports for select
  to authenticated
  using (user_id = (select auth.uid()));

-- スキーマ・テーブル権限（supabaseのデフォルト権限に合わせて明示）
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.assets to anon;
