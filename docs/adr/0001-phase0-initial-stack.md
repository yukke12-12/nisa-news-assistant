# ADR-0001: Phase 0 初期スタックと依存

日付: 2026-07-07 / 決定者: architect

- **npm workspaces**（モノレポ）… 追加ツールなしでExpoのMetroが自動検出する最小構成のため
- **expo ~57 / react-native 0.86 / react 19.2**（create-expo-app最新）… 04_architecture.md のExpo採用方針。最新安定SDK
- **expo-router ~57.0.3 ＋ expo-linking / expo-constants / react-native-screens / react-native-safe-area-context**… 03_screens.md のルート表と1:1のファイルベースルーティングに必須（バージョンはSDK 57のbundledNativeModules準拠）
- **jest-expo / jest / ts-jest**… CI必須のテスト基盤。mobileはjest-expoプリセット、sharedは純TSなのでts-jest
- **eslint 9 ＋ eslint-config-expo（mobile）/ typescript-eslint（shared）**… Expo公式lint設定と、非RNパッケージ用の標準TS lint
- **typescript ~6.0（mobile）/ ~5.9（shared）**… mobileはExpoテンプレート既定、sharedはts-jest 29の対応範囲に合わせた

補足: `npx expo install` はプロキシ遮断（api.expo.dev不達）のため使えず、`node_modules/expo/bundledNativeModules.json` の互換バージョンを直接指定してインストールした。
