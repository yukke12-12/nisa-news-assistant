/**
 * 物語生成プロバイダ — 04_architecture.md「AI（物語）: Claude API（claude-sonnet-5）」。
 * - 構造化出力（JSON schema）で受け、パース失敗時は1回だけ修復リトライ
 * - 安全チェックは生成と別呼び出しの2段構え（SafetyChecker）
 * - STORY_PROVIDER=mock でローカル/テスト用モックに切り替え
 */
import Anthropic from '@anthropic-ai/sdk';
import {
  storyOutputSchema,
  safetyResultSchema,
  type StoryOutput,
  type SafetyResult,
} from '../contracts.ts';
import {
  buildStorySystemPrompt,
  buildStoryUserPrompt,
  STORY_JSON_SCHEMA,
  type StoryPromptInput,
} from '../../_prompts/story.v1.ts';
import {
  buildSafetySystemPrompt,
  buildSafetyUserPrompt,
  SAFETY_JSON_SCHEMA,
} from '../../_prompts/safety.v1.ts';
import { env } from '../env.ts';

export interface StoryProvider {
  generate(input: StoryPromptInput): Promise<StoryOutput>;
}

export interface SafetyChecker {
  check(story: StoryOutput, age: number): Promise<SafetyResult>;
}

/** モデル呼び出し1回分の抽象（テストで差し替える） */
export type ModelCall = (args: {
  system: string;
  user: string;
  jsonSchema: Record<string, unknown>;
  maxTokens: number;
}) => Promise<string>;

const DEFAULT_STORY_MODEL = 'claude-sonnet-5';

function createAnthropicCall(): ModelCall {
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
  const model = env('STORY_MODEL') ?? DEFAULT_STORY_MODEL;
  return async ({ system, user, jsonSchema, maxTokens }) => {
    const response = await client.messages.create({
      model,
      max_tokens: maxTokens,
      system,
      // 生成時間目標15秒（F-02）のため思考は軽量に
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: jsonSchema },
      },
      messages: [{ role: 'user', content: user }],
    });
    if (response.stop_reason === 'refusal') {
      throw new Error('model refused the request');
    }
    return response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
  };
}

export class ClaudeStoryProvider implements StoryProvider {
  constructor(private readonly call: ModelCall = createAnthropicCall()) {}

  async generate(input: StoryPromptInput): Promise<StoryOutput> {
    const system = buildStorySystemPrompt();
    const user = buildStoryUserPrompt(input);
    const raw = await this.call({
      system,
      user,
      jsonSchema: STORY_JSON_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 8192,
    });

    const first = parseStory(raw, input.pageCount);
    if (first.ok) return first.story;

    // パース/検証失敗時は1回だけ修復リトライ（04）
    const repaired = await this.call({
      system,
      user:
        `${user}\n\n前回の出力は次の理由で不正でした: ${first.error}\n` +
        `前回の出力:\n${raw.slice(0, 4000)}\n\n指摘を修正し、スキーマに完全準拠したJSONだけを出力してください。`,
      jsonSchema: STORY_JSON_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 8192,
    });
    const second = parseStory(repaired, input.pageCount);
    if (second.ok) return second.story;
    throw new Error(`story parse failed after repair retry: ${second.error}`);
  }
}

export function parseStory(
  raw: string,
  expectedPageCount: number,
): { ok: true; story: StoryOutput } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { ok: false, error: `invalid JSON: ${(e as Error).message}` };
  }
  const parsed = storyOutputSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join('; ') };
  }
  if (parsed.data.pages.length !== expectedPageCount) {
    return {
      ok: false,
      error: `page count mismatch: expected ${expectedPageCount}, got ${parsed.data.pages.length}`,
    };
  }
  return { ok: true, story: parsed.data };
}

export class ClaudeSafetyChecker implements SafetyChecker {
  constructor(private readonly call: ModelCall = createAnthropicCall()) {}

  async check(story: StoryOutput, age: number): Promise<SafetyResult> {
    const raw = await this.call({
      system: buildSafetySystemPrompt(),
      user: buildSafetyUserPrompt(JSON.stringify(story), age),
      jsonSchema: SAFETY_JSON_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 1024,
    });
    const parsed = safetyResultSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      // 審査結果が読めない場合は安全側に倒す
      return { ok: false, reasons: ['安全チェックの応答を解析できませんでした'] };
    }
    return parsed.data;
  }
}

// ---- モック実装（ローカル開発・テスト・CI用） ----------------------------

export class MockStoryProvider implements StoryProvider {
  generate(input: StoryPromptInput): Promise<StoryOutput> {
    const pages = Array.from({ length: input.pageCount }, (_, i) => ({
      page: i + 1,
      text: `${input.childName}は ${input.theme}の せかいで たのしい はっけんを しました（${i + 1}ページめ）`,
      illustration_prompt: `A young child exploring a gentle ${input.theme} world, scene ${i + 1}`,
    }));
    return Promise.resolve({
      title: `${input.childName}と${input.theme}のぼうけん`.slice(0, 50),
      character_sheet: {
        appearance: `A cheerful ${input.age}-year-old child with round cheeks and bright eyes`,
        personality: 'すこし恥ずかしがりやだけど好奇心いっぱい',
      },
      pages,
    });
  }
}

export class MockSafetyChecker implements SafetyChecker {
  /** SAFETY_MOCK_NG=true で不合格を再現できる（再生成ループのテスト用） */
  check(_story: StoryOutput, _age: number): Promise<SafetyResult> {
    if (env('SAFETY_MOCK_NG') === 'true') {
      return Promise.resolve({ ok: false, reasons: ['モック: 意図的な不合格'] });
    }
    return Promise.resolve({ ok: true, reasons: [] });
  }
}

export function createStoryProvider(): StoryProvider {
  return env('STORY_PROVIDER') === 'mock' ? new MockStoryProvider() : new ClaudeStoryProvider();
}

export function createSafetyChecker(): SafetyChecker {
  return env('STORY_PROVIDER') === 'mock' ? new MockSafetyChecker() : new ClaudeSafetyChecker();
}
