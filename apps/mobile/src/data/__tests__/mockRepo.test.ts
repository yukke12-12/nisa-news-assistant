import { BACK_COVER_PAGE_NUMBER, COVER_PAGE_NUMBER } from '@ehontane/shared';
import { mockRepo } from '../mock/mockRepo';

jest.setTimeout(15000);

describe('モックリポジトリ（Phase 2データ層）', () => {
  it('手作り本の作成: 表紙＋8ページ＋裏表紙が用意される', async () => {
    const book = await mockRepo.createManualBook('てすとえほん');
    expect(book.origin).toBe('manual');
    const pages = await mockRepo.listPages(book.id);
    expect(pages).toHaveLength(10);
    expect(pages[0].page_number).toBe(COVER_PAGE_NUMBER);
    expect(pages.at(-1)!.page_number).toBe(BACK_COVER_PAGE_NUMBER);
  });

  it('AI生成: クレジットを消費し、挿絵が順次doneになりcompleteへ', async () => {
    const before = await mockRepo.getQuota();
    const { book_id } = await mockRepo.generateStory({
      child_profile_id: 'profile-1',
      theme: 'もり',
      page_count: 8,
      style_preset: 'crayon',
    });
    const after = await mockRepo.getQuota();
    expect(after.used_credits).toBeCloseTo(before.used_credits + 1);

    // プログレッシブ生成（700ms×8ページ＋余裕）を待つ
    await new Promise((r) => setTimeout(r, 700 * 9 + 500));
    const book = await mockRepo.getBook(book_id);
    expect(book?.status).toBe('complete');
    const pages = await mockRepo.listPages(book_id);
    const story = pages.filter(
      (p) => p.page_number !== COVER_PAGE_NUMBER && p.page_number !== BACK_COVER_PAGE_NUMBER,
    );
    expect(story.every((p) => p.illustration_status === 'done')).toBe(true);
  });

  it('名前変更・複製・削除が本棚に反映される', async () => {
    const book = await mockRepo.createManualBook('あいうえお');
    await mockRepo.renameBook(book.id, 'かきくけこ');
    expect((await mockRepo.getBook(book.id))?.title).toBe('かきくけこ');

    const copy = await mockRepo.duplicateBook(book.id);
    expect(copy.title).toContain('コピー');

    await mockRepo.deleteBook(book.id);
    expect(await mockRepo.getBook(book.id)).toBeNull();
  });

  it('ページ要素の保存と読み出し', async () => {
    const book = await mockRepo.createManualBook('そざいテスト');
    const pages = await mockRepo.listPages(book.id);
    const page = pages.find((p) => p.page_number === 1)!;
    await mockRepo.savePageElements(page.id, [
      {
        id: 'el-1',
        page_id: page.id,
        kind: 'asset',
        asset_id: 'ch-1',
        content: null,
        transform: { x: 0.3, y: 0.4, scale: 1.2, rotation: 0.1, flipX: true },
        z_index: 0,
        style: null,
      },
    ]);
    const loaded = await mockRepo.listPageElements(page.id);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].transform.flipX).toBe(true);
  });
});
