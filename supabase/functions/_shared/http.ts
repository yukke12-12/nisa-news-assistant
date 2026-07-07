import { isHttpError } from './errors.ts';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
} as const;

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** ハンドラ本体をCORS・エラーハンドリングで包む */
export function withHandler(
  handler: (req: Request) => Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    try {
      return await handler(req);
    } catch (e) {
      if (isHttpError(e)) {
        return json(e.status, { error: { code: e.code, message: e.message } });
      }
      console.error('unhandled error:', e);
      return json(500, { error: { code: 'internal', message: 'Internal server error' } });
    }
  };
}
