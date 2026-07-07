/**
 * 画像ストレージ抽象化。
 * - 本番: Supabase Storage（illustrationsバケット、非公開、service roleでアップロード）
 * - ローカルharness/CI: ファイルシステム（LOCAL_STORAGE_DIR）
 */
import { env, requireEnv } from '../env.ts';

export interface ImageStore {
  /** 保存してStorage参照パス（illustrations/{book_id}/{page}.png 形式）を返す */
  save(path: string, bytes: Uint8Array, contentType: string): Promise<string>;
}

export class SupabaseStorageStore implements ImageStore {
  async save(path: string, bytes: Uint8Array, contentType: string): Promise<string> {
    const baseUrl = requireEnv('SUPABASE_URL');
    const serviceKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
    const res = await fetch(`${baseUrl}/storage/v1/object/illustrations/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: bytes.slice().buffer as ArrayBuffer,
    });
    if (!res.ok) {
      throw new Error(`storage upload failed (${res.status}): ${await res.text()}`);
    }
    return `illustrations/${path}`;
  }
}

export class LocalFsStore implements ImageStore {
  constructor(private readonly baseDir: string) {}

  async save(path: string, bytes: Uint8Array, _contentType: string): Promise<string> {
    const full = `${this.baseDir}/illustrations/${path}`;
    const dir = full.slice(0, full.lastIndexOf('/'));
    await Deno.mkdir(dir, { recursive: true });
    await Deno.writeFile(full, bytes);
    return `illustrations/${path}`;
  }
}

export function createImageStore(): ImageStore {
  const localDir = env('LOCAL_STORAGE_DIR');
  if (localDir) return new LocalFsStore(localDir);
  return new SupabaseStorageStore();
}
