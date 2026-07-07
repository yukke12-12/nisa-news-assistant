-- 初期スキーマ — design/05_data_model.md が正。
-- 変更時は 05_data_model.md → 本マイグレーション → packages/shared/src/types.ts の順で更新する。

create extension if not exists pgcrypto;

-- ---- assets（素材マスタ、全ユーザー共有・読み取り専用） ----------------
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('background', 'character', 'prop')),
  name text not null,
  tags text[] not null default '{}',
  storage_path text not null,
  is_premium boolean not null default false,
  sort_order int not null default 0
);

create index assets_category_sort_idx on public.assets (category, sort_order);

-- ---- child_profiles ----------------------------------------------------
create table public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  age int not null check (age between 2 and 12),
  gender text check (gender in ('boy', 'girl')),
  favorites text[] not null default '{}'
    check (coalesce(array_length(favorites, 1), 0) <= 3),
  created_at timestamptz not null default now()
);

create index child_profiles_user_idx on public.child_profiles (user_id);

-- ---- books ---------------------------------------------------------------
create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  child_profile_id uuid references public.child_profiles (id) on delete set null,
  title text not null default '',
  status text not null default 'draft' check (status in ('draft', 'generating', 'complete')),
  origin text not null check (origin in ('ai', 'manual')),
  style_preset text check (style_preset in ('watercolor', 'crayon', 'anime', 'kirie')),
  theme text,
  page_count int not null check (page_count in (8, 12, 16)),
  format text not null default 'square148' check (format in ('square148', 'a5_landscape')),
  character_sheet jsonb,
  cover_image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index books_user_idx on public.books (user_id);

-- ---- pages ---------------------------------------------------------------
-- page_number: 表紙=0、裏表紙=999（packages/shared の定数と一致）
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  page_number int not null check (page_number >= 0),
  text text not null default '',
  text_style jsonb not null default '{}',
  illustration_path text,
  illustration_prompt text,
  illustration_status text not null default 'pending'
    check (illustration_status in ('pending', 'generating', 'done', 'failed')),
  background_color text not null default '#FFF9F0',
  updated_at timestamptz not null default now(),
  unique (book_id, page_number)
);

create index pages_book_idx on public.pages (book_id);

-- ---- page_elements（手作りモードの配置要素） ---------------------------
create table public.page_elements (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  kind text not null check (kind in ('asset', 'textbox')),
  asset_id uuid references public.assets (id),
  content text,
  transform jsonb not null default '{"x":0.5,"y":0.5,"scale":1,"rotation":0,"flipX":false}',
  z_index int not null default 0,
  style jsonb,
  check (
    (kind = 'asset' and asset_id is not null)
    or (kind = 'textbox' and content is not null)
  )
);

create index page_elements_page_idx on public.page_elements (page_id);

-- ---- quotas（月次生成枠。1冊=1.0、挿絵1枚再生成=0.1） -------------------
create table public.quotas (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  generation_credits_used numeric not null default 0 check (generation_credits_used >= 0),
  limit_credits numeric not null default 3.0,
  primary key (user_id, month)
);

-- ---- exports（PDF出力履歴） ---------------------------------------------
create table public.exports (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  format text not null check (format in ('square148', 'a5_landscape')),
  imposition boolean not null default false,
  watermarked boolean not null default true,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create index exports_user_idx on public.exports (user_id);

-- ---- updated_at 自動更新 -------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger books_set_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create trigger pages_set_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();
