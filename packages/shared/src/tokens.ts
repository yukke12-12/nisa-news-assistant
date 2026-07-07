/**
 * デザイントークン — design/03_screens.md「デザインシステム（トークン）」が正。
 * 色・角丸・フォントは必ずこのモジュール経由で参照する（ハードコード禁止）。
 */

export const colors = {
  /** 若葉グリーン — CTA・アクセント */
  primary: '#7BB661',
  /** たまご色 — バッジ・強調 */
  secondary: '#F7B733',
  /** 生成り — 背景 */
  bg: '#FFF9F0',
  /** 焦げ茶 — 本文 */
  text: '#4A3F35',
} as const;

export const radius = {
  /** カード・ボタン */
  card: 16,
} as const;

export const fonts = {
  /** UIフォント */
  ui: 'Zen Maru Gothic',
  /** 絵本本文フォント（F-04: 選択制3種）。実フォントファミリー名はフォント導入時に確定 */
  book: {
    maruGothic: 'Zen Maru Gothic',
    kyokasho: 'Klee One',
    tegaki: 'Yomogi',
  },
} as const;

export const a11y = {
  /** タップ領域の最小サイズ（pt）— WCAG AA・子ども向け配慮 */
  minTapTarget: 44,
} as const;

export type BookFontKey = keyof typeof fonts.book;

export const tokens = { colors, radius, fonts, a11y } as const;
