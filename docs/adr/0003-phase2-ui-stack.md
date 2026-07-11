# ADR-0003: Phase 2 UI実装の依存

日付: 2026-07-07 / 決定者: architect

- **zustand ^5**… エディタ等のローカル状態（04の状態管理方針）。純JSで軽量
- **@tanstack/react-query ^5**… サーバ状態（04）。Phase 2はモックリポジトリ経由、Phase 3でsupabase結線
- **@shopify/react-native-skia 2.6.2 / react-native-reanimated 4.5.0 / react-native-worklets 0.10.0 / react-native-gesture-handler ~2.32.0**… S-07/S-08キャンバスエディタ（04）。バージョンはSDK 57のbundledNativeModules準拠。reanimated 4はworklets分離のためreact-native-workletsを併せて追加（babel-preset-expoが自動で両プラグインを適用）
- **expo-font ~57 + @expo-google-fonts/zen-maru-gothic**… UIフォント（03: Zen Maru Gothic）。バンドル同梱でオフライン安全
- **モックデータ層（src/data/）**… Phase 2 DoD「モックデータで全画面遷移」のため、リポジトリ抽象＋インメモリ実装を採用。Phase 3で同インターフェースのsupabase実装に差し替える
