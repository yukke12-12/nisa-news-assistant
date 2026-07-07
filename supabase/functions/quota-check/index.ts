/**
 * quota-check — 現在の月間クォータ残量を返す（S-04の「今月あと◯冊」表示用）。
 * 生成系関数の前段検証そのものは _shared/quota.ts の consumeCredits が担う。
 */
import { withHandler, json } from '../_shared/http.ts';
import { getUserId } from '../_shared/auth.ts';
import { getDb } from '../_shared/db.ts';
import { getQuota } from '../_shared/quota.ts';

Deno.serve(
  withHandler(async (req) => {
    const userId = await getUserId(req);
    const quota = await getQuota(getDb(), userId);
    return json(200, quota);
  }),
);
