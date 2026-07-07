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

### reviewer検収結果: **APPROVE**（Critical/Major なし）
- 突合OK: トークン値=03一致 / 型定義=05の全7テーブルとカラム単位で一致 / シークレット混入なし / DoD再現（lint・typecheck・test 9件緑）
- 指摘反映済み: CIトリガに `claude/**` 追加・`permissions: contents: read` 明示（Minor#2/Nit#8）、mobileバージョン0.1.0に統一（Nit#5）
- 持ち越し指摘:
  - **Minor#1**: `orientation: "portrait"` は S-06 プレビューの横向き見開き（03）と将来衝突 → Phase 2 で expo-screen-orientation による画面単位制御か 03 への方針追記が必要
  - Nit#3: 04記載の「EAS Build preview」はCI未設定（Phase 0スコープ外、設計書側の整理要）
  - Nit#4: ルート.gitignoreの無関係エントリ整理
  - Nit#6: TypeScriptバージョン二本立て（mobile ~6.0 / shared ~5.9）はts-jest更新時に統一
  - Nit#7: fonts.book の教科書体/手書き風フォント名は暫定。導入時に確定値を03へ反映

### 次の一手
- Phase 1 開始（backend / ai-pipeline 並行、06_agent_team_plan.md参照）
  - backend: 05準拠マイグレーション＋RLS＋quota-check
  - ai-pipeline: generate-story / generate-image（モック画像プロバイダ含む）
