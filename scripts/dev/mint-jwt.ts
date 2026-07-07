/**
 * ローカルharness用のJWT発行（HS256）。
 * 使い方: JWT_SECRET=... deno run --allow-env scripts/dev/mint-jwt.ts <user-uuid>
 */
import { SignJWT } from 'npm:jose@^6.2.3';

const sub = Deno.args[0];
if (!sub) {
  console.error('usage: mint-jwt.ts <user-uuid>');
  Deno.exit(1);
}
const secret = Deno.env.get('JWT_SECRET');
if (!secret) {
  console.error('JWT_SECRET is required');
  Deno.exit(1);
}

const jwt = await new SignJWT({ role: 'authenticated' })
  .setProtectedHeader({ alg: 'HS256' })
  .setSubject(sub)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(new TextEncoder().encode(secret));

console.log(jwt);
