import { colors, radius, a11y, tokens } from '../tokens';
import {
  PAGE_COUNTS,
  COVER_PAGE_NUMBER,
  BACK_COVER_PAGE_NUMBER,
  FREE_MONTHLY_CREDITS,
  ILLUSTRATION_REGEN_CREDIT,
} from '../types';

describe('デザイントークン（design/03_screens.md 準拠）', () => {
  it('カラーパレットが設計書の値と一致する', () => {
    expect(colors.primary).toBe('#7BB661');
    expect(colors.secondary).toBe('#F7B733');
    expect(colors.bg).toBe('#FFF9F0');
    expect(colors.text).toBe('#4A3F35');
  });

  it('角丸・タップ領域が設計書の値と一致する', () => {
    expect(radius.card).toBe(16);
    expect(a11y.minTapTarget).toBe(44);
  });

  it('tokens 集約オブジェクトから全カテゴリにアクセスできる', () => {
    expect(tokens.colors).toBe(colors);
    expect(tokens.fonts.ui).toBe('Zen Maru Gothic');
    expect(Object.keys(tokens.fonts.book)).toHaveLength(3);
  });
});

describe('定数（design/05_data_model.md・02_features.md 準拠）', () => {
  it('ページ数の選択肢は 8/12/16', () => {
    expect(PAGE_COUNTS).toEqual([8, 12, 16]);
  });

  it('表紙=0・裏表紙=999', () => {
    expect(COVER_PAGE_NUMBER).toBe(0);
    expect(BACK_COVER_PAGE_NUMBER).toBe(999);
  });

  it('クォータ：無料3.0クレジット・挿絵再生成0.1', () => {
    expect(FREE_MONTHLY_CREDITS).toBe(3.0);
    expect(ILLUSTRATION_REGEN_CREDIT).toBe(0.1);
  });
});
