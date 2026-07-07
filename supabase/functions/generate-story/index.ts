/**
 * generate-story — 物語生成（04_architecture.md のパイプラインが正）。
 *
 * 1. 認証 → 入力検証（zod） → クォータ消費（1.0クレジット）
 * 2. 物語生成（構造化出力、パース失敗は1回修復リトライ = provider内）
 * 3. 安全チェック（別呼び出し）。不合格なら再生成（最大2回）
 * 4. books + pages をトランザクションで保存（status='generating'、挿絵はpending）
 * 5. 失敗時はクレジット払い戻し
 */
import { withHandler, json } from '../_shared/http.ts';
import { getUserId } from '../_shared/auth.ts';
import { getDb } from '../_shared/db.ts';
import { HttpError } from '../_shared/errors.ts';
import {
  consumeCredits,
  refundCredits,
  BOOK_GENERATION_CREDIT,
} from '../_shared/quota.ts';
import {
  generateStoryRequestSchema,
  COVER_PAGE_NUMBER,
  BACK_COVER_PAGE_NUMBER,
  type StoryOutput,
} from '../_shared/contracts.ts';
import {
  createStoryProvider,
  createSafetyChecker,
} from '../_shared/providers/story.ts';

/** 安全チェック不合格時の再生成回数上限（初回生成 + 最大2回） */
const MAX_SAFETY_REGENERATIONS = 2;

Deno.serve(
  withHandler(async (req) => {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'method_not_allowed', 'POST only');
    }
    const userId = await getUserId(req);

    const body = generateStoryRequestSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) {
      throw new HttpError(400, 'invalid_request', body.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
    }
    const { child_profile_id, theme, page_count, style_preset } = body.data;

    const sql = getDb();

    // 子どもプロフィール（所有チェック込み：直結DBはRLSを通らないため必須）
    const profiles = await sql`
      select name, age, favorites
      from public.child_profiles
      where id = ${child_profile_id} and user_id = ${userId}
    `;
    if (!profiles.length) {
      throw new HttpError(404, 'profile_not_found', 'child profile not found');
    }
    const profile = profiles[0] as { name: string; age: number; favorites: string[] };

    // クォータ消費（前段必須）
    await consumeCredits(sql, userId, BOOK_GENERATION_CREDIT);

    try {
      const provider = createStoryProvider();
      const safety = createSafetyChecker();
      const promptInput = {
        childName: profile.name,
        age: profile.age,
        favorites: profile.favorites ?? [],
        theme,
        pageCount: page_count,
      };

      // 生成 → 安全チェック。不合格は自動再生成（最大2回）
      let story: StoryOutput | null = null;
      let lastReasons: string[] = [];
      for (let attempt = 0; attempt <= MAX_SAFETY_REGENERATIONS; attempt++) {
        const candidate = await provider.generate(promptInput);
        const verdict = await safety.check(candidate, profile.age);
        if (verdict.ok) {
          story = candidate;
          break;
        }
        lastReasons = verdict.reasons;
        console.warn(`safety check failed (attempt ${attempt + 1}):`, verdict.reasons);
      }
      if (!story) {
        throw new HttpError(
          502,
          'safety_check_failed',
          `安全チェックを通過できませんでした: ${lastReasons.join(' / ')}`,
        );
      }

      // 保存（トランザクション）: 表紙0 + 本文1..N + 裏表紙999
      const bookId = await sql.begin(async (tx) => {
        const [book] = await tx`
          insert into public.books
            (user_id, child_profile_id, title, status, origin, style_preset, theme, page_count, character_sheet)
          values
            (${userId}, ${child_profile_id}, ${story.title}, 'generating', 'ai',
             ${style_preset}, ${theme}, ${page_count}, ${JSON.stringify(story.character_sheet)})
          returning id
        `;
        const rows = [
          {
            page_number: COVER_PAGE_NUMBER,
            text: story.title,
            illustration_prompt: null as string | null,
          },
          ...story.pages.map((p) => ({
            page_number: p.page,
            text: p.text,
            illustration_prompt: p.illustration_prompt as string | null,
          })),
          {
            page_number: BACK_COVER_PAGE_NUMBER,
            text: '',
            illustration_prompt: null as string | null,
          },
        ];
        for (const row of rows) {
          await tx`
            insert into public.pages (book_id, page_number, text, illustration_prompt)
            values (${book.id}, ${row.page_number}, ${row.text}, ${row.illustration_prompt})
          `;
        }
        return book.id as string;
      });

      return json(200, {
        book_id: bookId,
        title: story.title,
        pages: story.pages.map((p) => ({ page_number: p.page, text: p.text })),
      });
    } catch (e) {
      // 生成・保存に失敗したら消費分を払い戻す
      await refundCredits(sql, userId, BOOK_GENERATION_CREDIT).catch((re) =>
        console.error('refund failed:', re),
      );
      throw e;
    }
  }),
);
