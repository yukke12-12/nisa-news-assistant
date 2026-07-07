import { tokens } from '@ehontane/shared';

import appJson from '../app.json';

describe('アプリ設定と共有パッケージの結線', () => {
  it('expo-router のスキームが設定されている', () => {
    expect(appJson.expo.scheme).toBe('ehontane');
    expect(appJson.expo.plugins).toContain('expo-router');
  });

  it('バンドルIDが 01_concept.md の想定と一致する', () => {
    expect(appJson.expo.ios.bundleIdentifier).toBe('com.ehontane.app');
  });

  it('@ehontane/shared のトークンをモバイルから参照できる', () => {
    expect(tokens.colors.bg).toBe('#FFF9F0');
    expect(tokens.a11y.minTapTarget).toBeGreaterThanOrEqual(44);
  });
});
