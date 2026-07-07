/**
 * generate-image — 挿絵生成（04_architecture.md）。
 *
 * - page_number指定: そのページのみ再生成（0.1クレジット消費、S-07の挿絵さしかえ）
 * - 省略時: pendingの全ページを生成（初回。クレジットは物語生成の1.0に含まれるため追加消費なし）
 * - ページごとに並列生成（同時4、リトライ2）。失敗ページは status='failed'（後から再生成ボタン）
 * - 生成画像はモデレーションチェック → Storage保存 → pages更新（Realtimeでクライアントに届く）
 */
import { withHandler, json } from '../_shared/http.ts';
import { getUserId } from '../_shared/auth.ts';
import { getDb, type Sql } from '../_shared/db.ts';
import { HttpError } from '../_shared/errors.ts';
import {
  consumeCredits,
  refundCredits,
  ILLUSTRATION_REGEN_CREDIT,
} from '../_shared/quota.ts';
import { generateImageRequestSchema } from '../_shared/contracts.ts';
import { buildImagePrompt, STYLE_PRESETS } from '../_prompts/styles.v1.ts';
import { createImageProvider, createImageModerator } from '../_shared/providers/image.ts';
import { createImageStore } from '../_shared/providers/store.ts';

const CONCURRENCY = 4;
const MAX_RETRIES = 2;

interface TargetPage {
  id: string;
  page_number: number;
  illustration_prompt: string;
}

Deno.serve(
  withHandler(async (req) => {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'method_not_allowed', 'POST only');
    }
    const userId = await getUserId(req);

    const body = generateImageRequestSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) {
      throw new HttpError(400, 'invalid_request', body.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
    }
    const { book_id, page_number } = body.data;

    const sql = getDb();

    // 所有チェック（直結DBはRLSを通らないため必須）
    const books = await sql`
      select style_preset, character_sheet
      from public.books
      where id = ${book_id} and user_id = ${userId}
    `;
    if (!books.length) throw new HttpError(404, 'book_not_found', 'book not found');
    const book = books[0] as {
      style_preset: keyof typeof STYLE_PRESETS | null;
      character_sheet: { appearance?: string } | null;
    };
    const styleKey = book.style_preset ?? 'watercolor';

    // 対象ページの決定
    const isRegen = page_number !== undefined;
    const targets = (
      isRegen
        ? await sql`
            select id, page_number, illustration_prompt
            from public.pages
            where book_id = ${book_id} and page_number = ${page_number}
              and illustration_prompt is not null
          `
        : await sql`
            select id, page_number, illustration_prompt
            from public.pages
            where book_id = ${book_id} and illustration_status = 'pending'
              and illustration_prompt is not null
            order by page_number
          `
    ) as unknown as TargetPage[];

    if (!targets.length) {
      throw new HttpError(404, 'no_target_pages', '生成対象のページがありません');
    }

    // 再生成のみクレジット消費（初回生成は物語の1.0に含む）
    if (isRegen) {
      await consumeCredits(sql, userId, ILLUSTRATION_REGEN_CREDIT);
    }

    const provider = createImageProvider();
    const moderator = createImageModerator();
    const store = createImageStore();

    const generateOne = async (page: TargetPage): Promise<'done' | 'failed'> => {
      await sql`
        update public.pages set illustration_status = 'generating' where id = ${page.id}
      `;
      const { prompt, negativePrompt } = buildImagePrompt({
        styleKey,
        characterAppearance: book.character_sheet?.appearance ?? null,
        scenePrompt: page.illustration_prompt,
      });

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const bytes = await provider.generate({ prompt, negativePrompt });
          const verdict = await moderator.check(bytes);
          if (!verdict.ok) {
            console.warn(`moderation failed (page ${page.page_number}): ${verdict.reason}`);
            continue; // 再生成へ
          }
          const path = await store.save(
            `${book_id}/${page.page_number}.png`,
            bytes,
            'image/png',
          );
          await sql`
            update public.pages
            set illustration_status = 'done', illustration_path = ${path}
            where id = ${page.id}
          `;
          return 'done';
        } catch (e) {
          console.error(`image generation error (page ${page.page_number}, attempt ${attempt + 1}):`, e);
        }
      }
      await sql`
        update public.pages set illustration_status = 'failed' where id = ${page.id}
      `;
      return 'failed';
    };

    // 同時4の並列プール
    const results = new Map<number, 'done' | 'failed'>();
    const queue = [...targets];
    const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      for (;;) {
        const page = queue.shift();
        if (!page) return;
        results.set(page.page_number, await generateOne(page));
      }
    });
    await Promise.all(workers);

    const done = [...results.entries()].filter(([, s]) => s === 'done').map(([p]) => p);
    const failed = [...results.entries()].filter(([, s]) => s === 'failed').map(([p]) => p);

    // 再生成が全滅した場合は払い戻し
    if (isRegen && done.length === 0) {
      await refundCredits(sql, userId, ILLUSTRATION_REGEN_CREDIT).catch((re) =>
        console.error('refund failed:', re),
      );
    }

    // 全ページ完了していれば book を complete に
    await finalizeBookStatus(sql, book_id);

    return json(200, { book_id, generated: done.sort((a, b) => a - b), failed: failed.sort((a, b) => a - b) });
  }),
);

async function finalizeBookStatus(sql: Sql, bookId: string): Promise<void> {
  await sql`
    update public.books b
    set status = 'complete'
    where b.id = ${bookId}
      and b.status = 'generating'
      and not exists (
        select 1 from public.pages p
        where p.book_id = b.id
          and p.illustration_prompt is not null
          and p.illustration_status <> 'done'
      )
  `;
}
