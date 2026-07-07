import { assertEquals, assertRejects, assert } from './asserts.ts';
import {
  MockStoryProvider,
  MockSafetyChecker,
  ClaudeStoryProvider,
  parseStory,
  type ModelCall,
} from '../_shared/providers/story.ts';
import { MockImageProvider } from '../_shared/providers/image.ts';
import { storyOutputSchema } from '../_shared/contracts.ts';

const INPUT = {
  childName: 'たろう',
  age: 5,
  favorites: ['でんしゃ'],
  theme: 'もり',
  pageCount: 12,
};

Deno.test('MockStoryProvider: 8/12/16ページでスキーマ準拠の物語を返す', async () => {
  for (const pageCount of [8, 12, 16]) {
    const story = await new MockStoryProvider().generate({ ...INPUT, pageCount });
    const parsed = storyOutputSchema.safeParse(story);
    assertEquals(parsed.success, true);
    assertEquals(story.pages.length, pageCount);
  }
});

Deno.test('MockSafetyChecker: 既定でok', async () => {
  const story = await new MockStoryProvider().generate(INPUT);
  const verdict = await new MockSafetyChecker().check(story, 5);
  assertEquals(verdict.ok, true);
});

Deno.test('parseStory: ページ数不一致を検出する', async () => {
  const story = await new MockStoryProvider().generate({ ...INPUT, pageCount: 8 });
  const result = parseStory(JSON.stringify(story), 12);
  assertEquals(result.ok, false);
});

Deno.test('ClaudeStoryProvider: パース失敗時に1回だけ修復リトライする', async () => {
  const valid = await new MockStoryProvider().generate(INPUT);
  let calls = 0;
  const flakyCall: ModelCall = () => {
    calls++;
    return Promise.resolve(calls === 1 ? 'これはJSONではない' : JSON.stringify(valid));
  };
  const story = await new ClaudeStoryProvider(flakyCall).generate(INPUT);
  assertEquals(calls, 2);
  assertEquals(story.pages.length, INPUT.pageCount);
});

Deno.test('ClaudeStoryProvider: 修復リトライも失敗したらエラー（2回で打ち切り）', async () => {
  let calls = 0;
  const brokenCall: ModelCall = () => {
    calls++;
    return Promise.resolve('こわれた出力');
  };
  await assertRejects(() => new ClaudeStoryProvider(brokenCall).generate(INPUT));
  assertEquals(calls, 2);
});

Deno.test('MockImageProvider: PNGマジックバイトを返す', async () => {
  const bytes = await new MockImageProvider().generate({ prompt: 'x', negativePrompt: 'y' });
  const magic = [0x89, 0x50, 0x4e, 0x47];
  assert(magic.every((b, i) => bytes[i] === b), 'PNGヘッダではない');
});
