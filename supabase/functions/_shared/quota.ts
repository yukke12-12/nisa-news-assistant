import type { Sql } from './db.ts';
import { HttpError } from './errors.ts';

/** 1冊生成のクレジット消費（packages/shared/src/types.ts と一致させる） */
export const BOOK_GENERATION_CREDIT = 1.0;
/** 挿絵1枚再生成のクレジット消費 */
export const ILLUSTRATION_REGEN_CREDIT = 0.1;

export interface QuotaStatus {
  month: string;
  used_credits: number;
  limit_credits: number;
  remaining_credits: number;
}

/** 'YYYY-MM'（UTC基準） */
export function currentMonth(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function getQuota(sql: Sql, userId: string): Promise<QuotaStatus> {
  const month = currentMonth();
  const rows = await sql`
    select generation_credits_used::float8 as used, limit_credits::float8 as lim
    from public.quotas
    where user_id = ${userId} and month = ${month}
  `;
  const used = rows.length ? (rows[0].used as number) : 0;
  // 行が無い場合のlimitはテーブルのdefaultと同じ3.0
  const lim = rows.length ? (rows[0].lim as number) : 3.0;
  return {
    month,
    used_credits: used,
    limit_credits: lim,
    remaining_credits: Math.max(0, lim - used),
  };
}

/**
 * クォータ検証＋消費（全生成系の前段。04_architecture.md: quota-check）。
 * 上限超過なら 402 を投げる。原子的な条件付きUPDATEで並行リクエストの二重消費を防ぐ。
 */
export async function consumeCredits(
  sql: Sql,
  userId: string,
  credits: number,
): Promise<QuotaStatus> {
  const month = currentMonth();
  await sql`
    insert into public.quotas (user_id, month)
    values (${userId}, ${month})
    on conflict (user_id, month) do nothing
  `;
  const rows = await sql`
    update public.quotas
    set generation_credits_used = generation_credits_used + ${credits}
    where user_id = ${userId} and month = ${month}
      and generation_credits_used + ${credits} <= limit_credits
    returning generation_credits_used::float8 as used, limit_credits::float8 as lim
  `;
  if (!rows.length) {
    const q = await getQuota(sql, userId);
    throw new HttpError(
      402,
      'quota_exceeded',
      `今月の生成上限に達しました（${q.used_credits}/${q.limit_credits}クレジット使用済み）`,
    );
  }
  const { used, lim } = rows[0] as { used: number; lim: number };
  return {
    month,
    used_credits: used,
    limit_credits: lim,
    remaining_credits: Math.max(0, lim - used),
  };
}

/** 生成失敗時の払い戻し */
export async function refundCredits(sql: Sql, userId: string, credits: number): Promise<void> {
  const month = currentMonth();
  await sql`
    update public.quotas
    set generation_credits_used = greatest(0, generation_credits_used - ${credits})
    where user_id = ${userId} and month = ${month}
  `;
}
