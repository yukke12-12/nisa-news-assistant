/**
 * 挿絵生成プロバイダ — 04_architecture.md「AI（挿絵）: 抽象化レイヤで差し替え可能に」。
 * Phase 1はモック実装が正（06_agent_team_plan.md）。実プロバイダはPhase 3で結線する。
 */
import { env } from '../env.ts';

export interface ImageGenerationInput {
  prompt: string;
  negativePrompt: string;
}

export interface ImageProvider {
  /** PNGバイト列を返す */
  generate(input: ImageGenerationInput): Promise<Uint8Array>;
}

export interface ImageModerator {
  check(imageBytes: Uint8Array): Promise<{ ok: boolean; reason?: string }>;
}

/** 1x1の淡色PNG（モック用プレースホルダ） */
const PLACEHOLDER_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

export class MockImageProvider implements ImageProvider {
  generate(_input: ImageGenerationInput): Promise<Uint8Array> {
    const binary = atob(PLACEHOLDER_PNG_BASE64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return Promise.resolve(bytes);
  }
}

export class MockImageModerator implements ImageModerator {
  check(_imageBytes: Uint8Array): Promise<{ ok: boolean; reason?: string }> {
    if (env('IMAGE_MODERATION_MOCK_NG') === 'true') {
      return Promise.resolve({ ok: false, reason: 'モック: 意図的な不合格' });
    }
    return Promise.resolve({ ok: true });
  }
}

/** 実プロバイダ（gpt-image-1想定）はPhase 3で実装。設定漏れを早期検知するため明示的に失敗させる */
export class NotConfiguredImageProvider implements ImageProvider {
  generate(): Promise<Uint8Array> {
    return Promise.reject(
      new Error('real image provider is not implemented yet (Phase 3). Set IMAGE_PROVIDER=mock'),
    );
  }
}

export function createImageProvider(): ImageProvider {
  const kind = env('IMAGE_PROVIDER') ?? 'mock';
  return kind === 'mock' ? new MockImageProvider() : new NotConfiguredImageProvider();
}

export function createImageModerator(): ImageModerator {
  return new MockImageModerator();
}
