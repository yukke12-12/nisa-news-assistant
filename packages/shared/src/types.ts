/**
 * 共有型定義 — design/05_data_model.md のテーブル定義が正。
 * プロパティ名はSupabase（Postgres）のカラム名と一致させるため snake_case。
 * スキーマ変更時は 05_data_model.md → マイグレーション → この型 の順で更新する。
 */

// ---- 列挙・定数 -------------------------------------------------

export type BookStatus = 'draft' | 'generating' | 'complete';
export type BookOrigin = 'ai' | 'manual';
export type StylePreset = 'watercolor' | 'crayon' | 'anime' | 'kirie';
export type BookFormat = 'square148' | 'a5_landscape';
export type IllustrationStatus = 'pending' | 'generating' | 'done' | 'failed';
export type PageElementKind = 'asset' | 'textbox';
export type AssetCategory = 'background' | 'character' | 'prop';
export type Gender = 'boy' | 'girl' | null;
export type TextDirection = 'vertical' | 'horizontal';

/** 選択可能なページ数（F-02） */
export const PAGE_COUNTS = [8, 12, 16] as const;
export type PageCount = (typeof PAGE_COUNTS)[number];

/** 表紙のpage_number */
export const COVER_PAGE_NUMBER = 0;
/** 裏表紙のpage_number */
export const BACK_COVER_PAGE_NUMBER = 999;

/** 好きなものの最大登録数（F-01） */
export const MAX_FAVORITES = 3;

/** 無料プランの月間生成クレジット（quotas.limit_credits） */
export const FREE_MONTHLY_CREDITS = 3.0;
/** 1冊生成のクレジット消費 */
export const BOOK_GENERATION_CREDIT = 1.0;
/** 挿絵1枚再生成のクレジット消費（S-07） */
export const ILLUSTRATION_REGEN_CREDIT = 0.1;

// ---- JSONBペイロード --------------------------------------------

/** books.character_sheet — AI挿絵の一貫性用（04_architecture.md） */
export interface CharacterSheet {
  appearance: string;
  personality: string;
}

/** pages.text_style — フォント・サイズ・色・縦横・ふりがな（F-04） */
export interface TextStyle {
  font: string;
  size: number;
  color: string;
  direction: TextDirection;
  furigana: boolean;
}

/** page_elements.transform — 正規化座標(0-1)。判型が変わっても崩れない */
export interface ElementTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX: boolean;
}

// ---- テーブル行型 -----------------------------------------------

export interface ChildProfile {
  id: string;
  user_id: string;
  name: string;
  /** 2〜12 */
  age: number;
  gender: Gender;
  /** 最大 MAX_FAVORITES 件 */
  favorites: string[];
  created_at: string;
}

export interface Book {
  id: string;
  user_id: string;
  /** 手作りモードはnull可 */
  child_profile_id: string | null;
  title: string;
  status: BookStatus;
  origin: BookOrigin;
  style_preset: StylePreset | null;
  /** AI生成時のテーマ */
  theme: string | null;
  page_count: PageCount;
  format: BookFormat;
  character_sheet: CharacterSheet | null;
  /** Storage参照 */
  cover_image_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface Page {
  id: string;
  book_id: string;
  /** 表紙=COVER_PAGE_NUMBER、裏表紙=BACK_COVER_PAGE_NUMBER */
  page_number: number;
  text: string;
  /** 部分指定（DBデフォルト`{}`）。未指定キーはアプリ既定値を適用する（05準拠） */
  text_style: Partial<TextStyle>;
  /** AI挿絵のStorage参照 */
  illustration_path: string | null;
  /** 再生成用 */
  illustration_prompt: string | null;
  illustration_status: IllustrationStatus;
  background_color: string;
  updated_at: string;
}

export interface PageElement {
  id: string;
  page_id: string;
  kind: PageElementKind;
  /** kind='asset'時 */
  asset_id: string | null;
  /** kind='textbox'時 */
  content: string | null;
  transform: ElementTransform;
  z_index: number;
  /** テキスト装飾 */
  style: Partial<TextStyle> | null;
}

export interface Asset {
  id: string;
  category: AssetCategory;
  name: string;
  /** 検索用 */
  tags: string[];
  storage_path: string;
  /** v1.1課金開放用 */
  is_premium: boolean;
  sort_order: number;
}

export interface Quota {
  user_id: string;
  /** 'YYYY-MM' */
  month: string;
  /** 1冊=1.0、挿絵1枚再生成=0.1 */
  generation_credits_used: number;
  /** 無料=3.0、サブスク=999 */
  limit_credits: number;
}

export interface BookExport {
  id: string;
  book_id: string;
  user_id: string;
  format: BookFormat;
  /** 中綴じ面付け */
  imposition: boolean;
  watermarked: boolean;
  /** exports/、7日で自動削除 */
  storage_path: string;
  created_at: string;
}
