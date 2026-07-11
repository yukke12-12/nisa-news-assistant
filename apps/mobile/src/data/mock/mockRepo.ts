/**
 * インメモリのモックリポジトリ（Phase 2）。
 * - 300ms前後の擬似レイテンシでloading状態を再現
 * - S-11の「エラーを再現」トグル（failNextRequest）でerror状態を再現
 * - generateStoryはS-05のプログレッシブ表示を再現（ページが順にdoneになる）
 */
import type { Asset, Book, ChildProfile, Page, PageElement } from '@ehontane/shared';
import {
  BACK_COVER_PAGE_NUMBER,
  BOOK_GENERATION_CREDIT,
  COVER_PAGE_NUMBER,
  FREE_MONTHLY_CREDITS,
} from '@ehontane/shared';
import type { GenerateStoryInput, Repository } from '../repository';
import { buildMockPages, mockAssets, mockBooks, mockPage, mockProfiles, MOCK_USER_ID } from './fixtures';

let failNext = false;
/** S-11の開発用トグルから呼ぶ：次の1リクエストを失敗させる */
export function setFailNextRequest(v: boolean) {
  failNext = v;
}

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

async function simulate(): Promise<void> {
  await delay(200 + Math.random() * 250);
  if (failNext) {
    failNext = false;
    throw new Error('mock error (S-11のトグルで再現)');
  }
}

// ---- インメモリ状態 --------------------------------------------------------

const books = new Map<string, Book>(mockBooks.map((b) => [b.id, b]));
const pages = new Map<string, Page[]>([
  ['book-1', buildMockPages('book-1', 8, mockBooks[0].title)],
  ['book-2', buildMockPages('book-2', 8, mockBooks[1].title)],
]);
const elements = new Map<string, PageElement[]>();
const profiles = new Map<string, ChildProfile>(mockProfiles.map((p) => [p.id, p]));
let usedCredits = 1.0;

let seq = 100;
const newId = (prefix: string) => `${prefix}-${seq++}`;
const nowIso = () => new Date().toISOString();

function touchBook(book: Book): Book {
  const updated = { ...book, updated_at: nowIso() };
  books.set(updated.id, updated);
  return updated;
}

export const mockRepo: Repository = {
  async listBooks() {
    await simulate();
    return [...books.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  async getBook(id) {
    await simulate();
    return books.get(id) ?? null;
  },

  async createManualBook(title) {
    await simulate();
    const id = newId('book');
    const book: Book = {
      id,
      user_id: MOCK_USER_ID,
      child_profile_id: null,
      title,
      status: 'draft',
      origin: 'manual',
      style_preset: null,
      theme: null,
      page_count: 8,
      format: 'square148',
      character_sheet: null,
      cover_image_path: null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    books.set(id, book);
    pages.set(id, buildMockPages(id, 8, title).map((p) => ({ ...p, text: p.page_number === COVER_PAGE_NUMBER ? title : '' })));
    return book;
  },

  async duplicateBook(id) {
    await simulate();
    const src = books.get(id);
    if (!src) throw new Error('book not found');
    const copyId = newId('book');
    const copy: Book = { ...src, id: copyId, title: `${src.title}（コピー）`, created_at: nowIso(), updated_at: nowIso() };
    books.set(copyId, copy);
    pages.set(copyId, (pages.get(id) ?? []).map((p) => ({ ...p, id: `${copyId}-p${p.page_number}`, book_id: copyId })));
    return copy;
  },

  async renameBook(id, title) {
    await simulate();
    const book = books.get(id);
    if (!book) throw new Error('book not found');
    touchBook({ ...book, title });
  },

  async deleteBook(id) {
    await simulate();
    books.delete(id);
    pages.delete(id);
  },

  async listPages(bookId) {
    await simulate();
    return [...(pages.get(bookId) ?? [])].sort((a, b) => a.page_number - b.page_number);
  },

  async addPage(bookId) {
    await simulate();
    const list = pages.get(bookId);
    const book = books.get(bookId);
    if (!list || !book) throw new Error('book not found');
    const storyNumbers = list
      .map((p) => p.page_number)
      .filter((n) => n !== COVER_PAGE_NUMBER && n !== BACK_COVER_PAGE_NUMBER);
    const nextNumber = (storyNumbers.length ? Math.max(...storyNumbers) : 0) + 1;
    const page = mockPage(bookId, nextNumber, '', 'done');
    list.push(page);
    touchBook(book);
    return page;
  },

  async updatePageBackground(pageId, color) {
    await delay(80);
    for (const list of pages.values()) {
      const i = list.findIndex((p) => p.id === pageId);
      if (i >= 0) {
        list[i] = { ...list[i], background_color: color, updated_at: nowIso() };
        return;
      }
    }
    throw new Error('page not found');
  },

  async updatePageText(pageId, text) {
    await simulate();
    for (const [bookId, list] of pages) {
      const i = list.findIndex((p) => p.id === pageId);
      if (i >= 0) {
        list[i] = { ...list[i], text, updated_at: nowIso() };
        const book = books.get(bookId);
        if (book) touchBook(book);
        return;
      }
    }
    throw new Error('page not found');
  },

  async listPageElements(pageId) {
    await simulate();
    return [...(elements.get(pageId) ?? [])];
  },

  async savePageElements(pageId, next) {
    // エディタの自動保存（2秒デバウンス）から高頻度で呼ばれるためレイテンシ短め
    await delay(80);
    elements.set(pageId, next.map((e) => ({ ...e })));
  },

  async generateStory(input: GenerateStoryInput) {
    await simulate();
    if (FREE_MONTHLY_CREDITS - usedCredits < BOOK_GENERATION_CREDIT) {
      throw new Error('今月の生成上限に達しました');
    }
    usedCredits += BOOK_GENERATION_CREDIT;

    const profile = profiles.get(input.child_profile_id);
    const name = profile?.name ?? 'ぼうけんしゃ';
    const id = newId('book');
    const book: Book = {
      id,
      user_id: MOCK_USER_ID,
      child_profile_id: input.child_profile_id,
      title: `${name}と${input.theme}のぼうけん`,
      status: 'generating',
      origin: 'ai',
      style_preset: input.style_preset,
      theme: input.theme,
      page_count: input.page_count,
      format: 'square148',
      character_sheet: { appearance: 'a cheerful child', personality: 'こうきしんおうせい' },
      cover_image_path: null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    books.set(id, book);

    // 本文は即時、挿絵はpending → 700msごとに順次done（S-05のプログレッシブ表示を再現）
    const generated = buildMockPages(id, input.page_count, book.title).map((p) => ({
      ...p,
      illustration_status:
        p.page_number >= 1 && p.page_number !== BACK_COVER_PAGE_NUMBER ? ('pending' as const) : p.illustration_status,
    }));
    pages.set(id, generated);

    const timer = setInterval(() => {
      const list = pages.get(id);
      if (!list) return clearInterval(timer);
      const next = list.find((p) => p.illustration_status === 'pending');
      if (!next) {
        clearInterval(timer);
        touchBook({ ...books.get(id)!, status: 'complete' });
        return;
      }
      list[list.indexOf(next)] = { ...next, illustration_status: 'done', updated_at: nowIso() };
    }, 700);

    return { book_id: id };
  },

  async listProfiles() {
    await simulate();
    return [...profiles.values()];
  },

  async createProfile(input) {
    await simulate();
    const id = newId('profile');
    const profile: ChildProfile = {
      id,
      user_id: MOCK_USER_ID,
      name: input.name,
      age: input.age,
      gender: null,
      favorites: input.favorites.slice(0, 3),
      created_at: nowIso(),
    };
    profiles.set(id, profile);
    return profile;
  },

  async deleteProfile(id) {
    await simulate();
    profiles.delete(id);
  },

  async listAssets() {
    await simulate();
    return mockAssets as Asset[];
  },

  async getQuota() {
    await simulate();
    return {
      month: new Date().toISOString().slice(0, 7),
      used_credits: usedCredits,
      limit_credits: FREE_MONTHLY_CREDITS,
      remaining_credits: Math.max(0, FREE_MONTHLY_CREDITS - usedCredits),
    };
  },

  async exportPdf(_bookId, _opts) {
    // PDF生成の進捗を演出（実装はPhase 3のexport-pdf）
    await delay(1600);
    if (failNext) {
      failNext = false;
      throw new Error('mock error');
    }
    return { url: 'mock://exports/preview.pdf' };
  },
};

/** S-08で絵文字を引くためのヘルパ（モック限定） */
export function assetEmoji(assetId: string): string {
  return mockAssets.find((a) => a.id === assetId)?.emoji ?? '❔';
}
