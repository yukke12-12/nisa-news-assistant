/**
 * Edge Functions の入出力契約（zodが正）。
 * クライアント側の型は packages/shared/src/api.ts に手動ミラーしている —
 * ここを変えたら必ず api.ts も更新すること（architect管理）。
 */
import { z } from 'zod';

export const PAGE_COUNTS = [8, 12, 16] as const;
export const STYLE_PRESETS = ['watercolor', 'crayon', 'anime', 'kirie'] as const;

export const COVER_PAGE_NUMBER = 0;
export const BACK_COVER_PAGE_NUMBER = 999;

// ---- generate-story ------------------------------------------------------

export const generateStoryRequestSchema = z.object({
  child_profile_id: z.string().uuid(),
  theme: z.string().trim().min(1).max(100),
  page_count: z.union([z.literal(8), z.literal(12), z.literal(16)]),
  style_preset: z.enum(STYLE_PRESETS),
});
export type GenerateStoryRequest = z.infer<typeof generateStoryRequestSchema>;

/** Claudeからの構造化出力（04_architecture.md のJSONスキーマと1:1） */
export const storyOutputSchema = z
  .object({
    title: z.string().trim().min(1).max(50),
    character_sheet: z.object({
      appearance: z.string().trim().min(1),
      personality: z.string().trim().min(1),
    }),
    pages: z
      .array(
        z.object({
          page: z.number().int().min(1),
          // 1ページ40〜80字目標。モデル出力ゆらぎ許容で上限120字
          text: z.string().trim().min(1).max(120),
          illustration_prompt: z.string().trim().min(1),
        }),
      )
      .min(1),
  })
  .superRefine((story, ctx) => {
    const expected = story.pages.length;
    const pageNumbers = story.pages.map((p) => p.page).sort((a, b) => a - b);
    for (let i = 0; i < expected; i++) {
      if (pageNumbers[i] !== i + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `pages[].page は1..${expected}の連番であること`,
        });
        break;
      }
    }
  });
export type StoryOutput = z.infer<typeof storyOutputSchema>;

// ---- generate-image ------------------------------------------------------

export const generateImageRequestSchema = z.object({
  book_id: z.string().uuid(),
  /** 指定時: そのページのみ再生成（0.1クレジット消費）。省略時: pending全ページを生成 */
  page_number: z.number().int().min(0).optional(),
});
export type GenerateImageRequest = z.infer<typeof generateImageRequestSchema>;

// ---- 安全チェック --------------------------------------------------------

export const safetyResultSchema = z.object({
  ok: z.boolean(),
  reasons: z.array(z.string()),
});
export type SafetyResult = z.infer<typeof safetyResultSchema>;
