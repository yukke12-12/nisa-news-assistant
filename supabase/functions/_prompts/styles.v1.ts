/**
 * 絵柄スタイルプリセット v1 — F-02の4種。スタイル一貫性の担保（04_architecture.md）。
 * 各スタイルは固定のスタイルプロンプト＋ネガティブ指定を持つ。
 */

export const STYLES_PROMPT_VERSION = 'styles.v1';

export interface StylePreset {
  label: string;
  stylePrompt: string;
  negativePrompt: string;
}

export const STYLE_PRESETS: Record<'watercolor' | 'crayon' | 'anime' | 'kirie', StylePreset> = {
  watercolor: {
    label: '水彩',
    stylePrompt:
      'soft watercolor children\'s book illustration, gentle pastel palette, light paper texture, warm and cozy',
    negativePrompt: 'photorealistic, 3d render, dark, scary, text, watermark',
  },
  crayon: {
    label: 'クレヨン',
    stylePrompt:
      'crayon drawing children\'s book illustration, bold waxy strokes, bright cheerful colors, childlike charm',
    negativePrompt: 'photorealistic, 3d render, dark, scary, text, watermark',
  },
  anime: {
    label: 'アニメ調',
    stylePrompt:
      'gentle anime style children\'s book illustration, clean lineart, soft cel shading, big expressive eyes, kid-friendly',
    negativePrompt: 'photorealistic, violent, dark, scary, text, watermark',
  },
  kirie: {
    label: '切り絵',
    stylePrompt:
      'paper-cut collage (kirie) children\'s book illustration, layered colored paper shapes, soft shadows, handcrafted feel',
    negativePrompt: 'photorealistic, 3d render, dark, scary, text, watermark',
  },
};

/** キャラ一貫性: character_sheet を全ページのプロンプトに前置（04_architecture.md） */
export function buildImagePrompt(args: {
  styleKey: keyof typeof STYLE_PRESETS;
  characterAppearance: string | null;
  scenePrompt: string;
}): { prompt: string; negativePrompt: string } {
  const style = STYLE_PRESETS[args.styleKey];
  const character = args.characterAppearance
    ? `Main character: ${args.characterAppearance}. `
    : '';
  return {
    prompt: `${style.stylePrompt}. ${character}Scene: ${args.scenePrompt}`,
    negativePrompt: style.negativePrompt,
  };
}
