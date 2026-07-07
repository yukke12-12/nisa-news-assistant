# 引き継ぎメモ（docs/handoff.md）

セッションをまたぐ引き継ぎはここに「完了・未完・次の一手」を追記する（新しいものを上に）。

---

## 2026-07-07 Phase 0（architect）

### 完了
- モノレポ初期化：npm workspaces（`apps/*`, `packages/*`）
  - `apps/mobile` … Expo SDK 57 + TypeScript + expo-router（app/_layout.tsx, app/index.tsx はPhase 0用プレースホルダ）
  - `packages/shared` … デザイントークン（tokens.ts、03準拠）＋共有型（types.ts、05準拠・snake_case）
  - `supabase/` … README＋空ディレクトリ（実装はPhase 1）
- CI：`.github/workflows/ci.yml`（npm ci → lint → typecheck → test、Node 22）
- CLAUDE.md / docs/adr/0001 / 本ファイル
- DoD検証：`npm run lint && npm run typecheck && npm test` 全緑（テスト9件）。`expo export --platform ios` でMetroバンドル成功（起動可能性の代理確認）

### 未完・注意
- 実機/シミュレータでの起動確認は未実施（コンテナ環境のため）。次にローカルで `cd apps/mobile && npm run start` で確認推奨
- フォント（Zen Maru Gothic等）は未導入。tokens.tsのフォント名は導入時に確定させる
- この環境では `npx expo install` がプロキシで失敗する。依存追加時は `node_modules/expo/bundledNativeModules.json` のバージョンを直接指定すること（ADR-0001参照）
- reviewer検収：（このセッションの最後に結果を追記）

### 次の一手
- Phase 1 開始（backend / ai-pipeline 並行、06_agent_team_plan.md参照）
  - backend: 05準拠マイグレーション＋RLS＋quota-check
  - ai-pipeline: generate-story / generate-image（モック画像プロバイダ含む）
