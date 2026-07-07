/**
 * Edge Functions API契約（クライアント側ミラー）。
 * 正は supabase/functions/_shared/contracts.ts（zod）。
 * contracts.ts を変更したら必ずここも更新すること（architect管理）。
 */
import type { PageCount, StylePreset } from './types';

// ---- generate-story ------------------------------------------------------

export interface GenerateStoryRequest {
  child_profile_id: string;
  /** 1〜100字 */
  theme: string;
  page_count: PageCount;
  style_preset: StylePreset;
}

export interface GenerateStoryResponse {
  book_id: string;
  title: string;
  pages: { page_number: number; text: string }[];
}

// ---- generate-image ------------------------------------------------------

export interface GenerateImageRequest {
  book_id: string;
  /** 指定時: そのページのみ再生成（0.1クレジット）。省略時: pending全ページ */
  page_number?: number;
}

export interface GenerateImageResponse {
  book_id: string;
  generated: number[];
  failed: number[];
}

// ---- quota-check ---------------------------------------------------------

export interface QuotaCheckResponse {
  /** 'YYYY-MM' */
  month: string;
  used_credits: number;
  limit_credits: number;
  remaining_credits: number;
}

// ---- エラーレスポンス（withHandler共通形式） -----------------------------

export interface ApiErrorResponse {
  error: {
    /** 'unauthorized' | 'invalid_request' | 'quota_exceeded' | 'safety_check_failed' など */
    code: string;
    message: string;
  };
}
