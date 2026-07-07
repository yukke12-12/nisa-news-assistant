import postgres from 'postgres';
import { env, requireEnv } from './env.ts';

export type Sql = ReturnType<typeof postgres>;

let sql: Sql | null = null;

/**
 * Postgres接続（service role相当の直結。RLSはバイパスされるため、
 * 呼び出し側で必ず user_id の所有チェックを行うこと）。
 * SUPABASE_DB_URL はSupabase Edge Runtimeが自動注入。ローカルharnessは DATABASE_URL を設定する。
 */
export function getDb(): Sql {
  if (!sql) {
    const url = env('SUPABASE_DB_URL') ?? requireEnv('DATABASE_URL');
    // prepare: false — Supabaseの接続プーラ（transaction mode）互換
    sql = postgres(url, { prepare: false, max: 4 });
  }
  return sql;
}
