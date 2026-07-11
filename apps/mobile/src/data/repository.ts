/**
 * データアクセスの抽象化。Phase 2はモック実装（mock/）、Phase 3でsupabase実装に差し替える。
 * 型は @ehontane/shared（05準拠・snake_case）をそのまま使う。
 */
import type {
  Asset,
  Book,
  ChildProfile,
  Page,
  PageCount,
  PageElement,
  StylePreset,
} from '@ehontane/shared';

export interface GenerateStoryInput {
  child_profile_id: string;
  theme: string;
  page_count: PageCount;
  style_preset: StylePreset;
}

export interface Repository {
  // 本棚（S-02）
  listBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | null>;
  createManualBook(title: string): Promise<Book>;
  duplicateBook(id: string): Promise<Book>;
  renameBook(id: string, title: string): Promise<void>;
  deleteBook(id: string): Promise<void>;

  // ページ（S-06/S-07）
  listPages(bookId: string): Promise<Page[]>;
  addPage(bookId: string): Promise<Page>;
  updatePageText(pageId: string, text: string): Promise<void>;
  updatePageBackground(pageId: string, color: string): Promise<void>;
  listPageElements(pageId: string): Promise<PageElement[]>;
  savePageElements(pageId: string, elements: PageElement[]): Promise<void>;

  // 生成（S-04/S-05。Phase 3でEdge Functionsに結線）
  generateStory(input: GenerateStoryInput): Promise<{ book_id: string }>;

  // プロフィール（S-10）
  listProfiles(): Promise<ChildProfile[]>;
  createProfile(input: { name: string; age: number; favorites: string[] }): Promise<ChildProfile>;
  deleteProfile(id: string): Promise<void>;

  // 素材（S-08）
  listAssets(): Promise<Asset[]>;

  // クォータ（S-04/S-11）
  getQuota(): Promise<{ month: string; used_credits: number; limit_credits: number; remaining_credits: number }>;

  // PDF出力（S-09。Phase 3でexport-pdfに結線）
  exportPdf(bookId: string, opts: { format: Book['format']; imposition: boolean }): Promise<{ url: string }>;
}
