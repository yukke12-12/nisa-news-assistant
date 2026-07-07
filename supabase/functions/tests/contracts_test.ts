import { assertEquals } from './asserts.ts';
import {
  generateStoryRequestSchema,
  generateImageRequestSchema,
  storyOutputSchema,
} from '../_shared/contracts.ts';

const validRequest = {
  child_profile_id: '10000000-0000-4000-8000-000000000001',
  theme: 'きょうりゅう',
  page_count: 8,
  style_preset: 'watercolor',
};

Deno.test('generate-story: 正常な入力を受理する', () => {
  assertEquals(generateStoryRequestSchema.safeParse(validRequest).success, true);
});

Deno.test('generate-story: 不正なpage_countを拒否する', () => {
  const r = generateStoryRequestSchema.safeParse({ ...validRequest, page_count: 10 });
  assertEquals(r.success, false);
});

Deno.test('generate-story: 未知のstyle_presetを拒否する', () => {
  const r = generateStoryRequestSchema.safeParse({ ...validRequest, style_preset: 'oil' });
  assertEquals(r.success, false);
});

Deno.test('generate-story: 100字超のthemeを拒否する（インジェクション対策の一部）', () => {
  const r = generateStoryRequestSchema.safeParse({ ...validRequest, theme: 'あ'.repeat(101) });
  assertEquals(r.success, false);
});

Deno.test('generate-image: page_number省略可・負数拒否', () => {
  const base = { book_id: '20000000-0000-4000-8000-000000000001' };
  assertEquals(generateImageRequestSchema.safeParse(base).success, true);
  assertEquals(generateImageRequestSchema.safeParse({ ...base, page_number: 3 }).success, true);
  assertEquals(generateImageRequestSchema.safeParse({ ...base, page_number: -1 }).success, false);
});

function validStory(pageCount: number) {
  return {
    title: 'はなことたね',
    character_sheet: { appearance: 'a small girl', personality: 'genki' },
    pages: Array.from({ length: pageCount }, (_, i) => ({
      page: i + 1,
      text: 'はなこは たねを うえました',
      illustration_prompt: 'a girl planting a seed',
    })),
  };
}

Deno.test('story出力: 正常な構造を受理する', () => {
  assertEquals(storyOutputSchema.safeParse(validStory(8)).success, true);
});

Deno.test('story出力: pageの連番が崩れていたら拒否する', () => {
  const story = validStory(8);
  story.pages[3].page = 99;
  assertEquals(storyOutputSchema.safeParse(story).success, false);
});

Deno.test('story出力: 120字超の本文を拒否する', () => {
  const story = validStory(8);
  story.pages[0].text = 'あ'.repeat(121);
  assertEquals(storyOutputSchema.safeParse(story).success, false);
});
