import { jwtVerify, decodeJwt } from 'jose';
import { HttpError } from './errors.ts';
import { env } from './env.ts';

/**
 * リクエストの Authorization: Bearer <jwt> から user id (sub) を取り出す。
 *
 * - JWT_SECRET（または SUPABASE_JWT_SECRET）が設定されていれば HS256 で署名検証する（推奨・ローカルharness必須）
 * - 未設定の場合はデコードのみ：Supabase Edge Runtime はゲートウェイで verify_jwt=true の
 *   署名検証を通過したリクエストだけを関数に渡すため。防御多層化のため本番でも secret 設定を推奨
 */
export async function getUserId(req: Request): Promise<string> {
  const auth = req.headers.get('authorization') ?? '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new HttpError(401, 'unauthorized', 'missing bearer token');
  const token = match[1];

  const secret = env('JWT_SECRET') ?? env('SUPABASE_JWT_SECRET');
  try {
    let sub: string | undefined;
    if (secret) {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
        algorithms: ['HS256'],
      });
      sub = payload.sub;
    } else {
      sub = decodeJwt(token).sub;
    }
    if (!sub) throw new Error('no sub claim');
    return sub;
  } catch {
    throw new HttpError(401, 'unauthorized', 'invalid token');
  }
}
