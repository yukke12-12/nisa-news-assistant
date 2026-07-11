/** モックデータ（Phase 2 DoD「モックデータで全画面遷移」用） */
import type { Asset, Book, ChildProfile, Page } from '@ehontane/shared';
import { BACK_COVER_PAGE_NUMBER, COVER_PAGE_NUMBER } from '@ehontane/shared';

const now = new Date().toISOString();

export const MOCK_USER_ID = 'mock-user-0000';

export const mockProfiles: ChildProfile[] = [
  {
    id: 'profile-1',
    user_id: MOCK_USER_ID,
    name: 'はなこ',
    age: 4,
    gender: 'girl',
    favorites: ['きょうりゅう', 'いちご'],
    created_at: now,
  },
];

export const mockBooks: Book[] = [
  {
    id: 'book-1',
    user_id: MOCK_USER_ID,
    child_profile_id: 'profile-1',
    title: 'はなことほしのたね',
    status: 'complete',
    origin: 'ai',
    style_preset: 'watercolor',
    theme: 'うちゅう',
    page_count: 8,
    format: 'square148',
    character_sheet: {
      appearance: 'A cheerful 4-year-old girl with short black hair and a yellow dress',
      personality: 'こうきしんいっぱい',
    },
    cover_image_path: null,
    created_at: now,
    updated_at: now,
  },
  {
    id: 'book-2',
    user_id: MOCK_USER_ID,
    child_profile_id: null,
    title: 'つくりかけのえほん',
    status: 'draft',
    origin: 'manual',
    style_preset: null,
    theme: null,
    page_count: 8,
    format: 'square148',
    character_sheet: null,
    cover_image_path: null,
    created_at: now,
    updated_at: now,
  },
];

const storyTexts = [
  'はなこは にわで ちいさな たねを みつけました',
  'たねは よるになると きらきら ひかりだしました',
  '「おほしさまの たねだ！」はなこは そらを みあげました',
  'たねから つるが のびて そらまで とどきました',
  'はなこは つるを のぼって ほしの くにへ いきました',
  'ほしの こどもたちと かくれんぼを して あそびました',
  '「また きてね」ほしたちが ておふって いいました',
  'あさになると はなこは おふとんの なか。てのひらには ほしの かけらが ひとつ',
];

export function buildMockPages(bookId: string, pageCount: number, title: string): Page[] {
  const pages: Page[] = [];
  pages.push(mockPage(bookId, COVER_PAGE_NUMBER, title, 'done'));
  for (let i = 1; i <= pageCount; i++) {
    pages.push(mockPage(bookId, i, storyTexts[(i - 1) % storyTexts.length], 'done'));
  }
  pages.push(mockPage(bookId, BACK_COVER_PAGE_NUMBER, '', 'done'));
  return pages;
}

export function mockPage(
  bookId: string,
  pageNumber: number,
  text: string,
  illustrationStatus: Page['illustration_status'],
): Page {
  return {
    id: `${bookId}-p${pageNumber}`,
    book_id: bookId,
    page_number: pageNumber,
    text,
    text_style: {},
    illustration_path: null,
    illustration_prompt: pageNumber >= 1 && pageNumber < 900 ? `scene ${pageNumber}` : null,
    illustration_status: illustrationStatus,
    background_color: '', // 空はアプリ既定（tokens.colors.bg）を使う
    updated_at: now,
  };
}

/** 素材ライブラリ（S-08）。storage_pathは未配信のため、モックでは絵文字で描画する */
export const mockAssets: (Asset & { emoji: string })[] = [
  { id: 'bg-1', category: 'background', name: 'そらのはら', tags: ['そら'], storage_path: 'assets/bg/sky.png', is_premium: false, sort_order: 0, emoji: '🌤️' },
  { id: 'bg-2', category: 'background', name: 'よるのそら', tags: ['よる'], storage_path: 'assets/bg/night.png', is_premium: false, sort_order: 1, emoji: '🌃' },
  { id: 'bg-3', category: 'background', name: 'うみ', tags: ['うみ'], storage_path: 'assets/bg/sea.png', is_premium: false, sort_order: 2, emoji: '🌊' },
  { id: 'ch-1', category: 'character', name: 'ことり', tags: ['とり'], storage_path: 'assets/ch/bird.png', is_premium: false, sort_order: 0, emoji: '🐦' },
  { id: 'ch-2', category: 'character', name: 'くまさん', tags: ['くま'], storage_path: 'assets/ch/bear.png', is_premium: false, sort_order: 1, emoji: '🧸' },
  { id: 'ch-3', category: 'character', name: 'きょうりゅう', tags: ['きょうりゅう'], storage_path: 'assets/ch/dino.png', is_premium: false, sort_order: 2, emoji: '🦕' },
  { id: 'pr-1', category: 'prop', name: 'おほしさま', tags: ['ほし'], storage_path: 'assets/pr/star.png', is_premium: false, sort_order: 0, emoji: '⭐' },
  { id: 'pr-2', category: 'prop', name: 'おはな', tags: ['はな'], storage_path: 'assets/pr/flower.png', is_premium: false, sort_order: 1, emoji: '🌸' },
  { id: 'pr-3', category: 'prop', name: 'ふうせん', tags: ['ふうせん'], storage_path: 'assets/pr/balloon.png', is_premium: false, sort_order: 2, emoji: '🎈' },
];
