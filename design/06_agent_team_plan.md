# 06. エージェントチーム計画

マルチエージェント開発体制の定義。エージェント定義の実体は `.claude/agents/` 配下にあり、本書はチーム構成・フェーズ計画・ゲート条件・運用ルールの正とする。

## チーム構成（7エージェント）

| エージェント | 役割 | 主担当 |
| --- | --- | --- |
| architect | 設計判断・ディレクトリ構成・型定義の番人 | packages/shared、全体整合 |
| mobile-ui | 画面実装（expo-router / コンポーネント / デザイントークン） | apps/mobile |
| editor-canvas | Skiaキャンバスエディタ専任（最難関のため分離） | S-07/S-08 |
| backend | Supabaseスキーマ・RLS・Edge Functions | supabase/ |
| ai-pipeline | 物語/挿絵生成・プロンプト設計・安全チェック | generate-story / generate-image |
| qa | テスト作成・実行・E2E（Maestro）・バグ報告 | 全体 |
| reviewer | コードレビュー・設計書との突合・受け入れ判定 | 全体（読み取り専用） |

## フェーズ計画

各Phase終了時に reviewer がAPPROVEし、qa のテストが緑であることがゲート条件。

### Phase 0：足場（architect主導）— 目安1セッション

- モノレポ初期化（apps/mobile = Expo TS、supabase/、packages/shared）
- CI（lint/typecheck/test）、デザイントークン、CLAUDE.md整備
- **DoD**: `npm run lint && npm run typecheck && npm test` が通る空アプリが起動

キックオフプロンプト（これをClaude Codeに貼る）:

```
design/ フォルダの設計書（README〜06）を読み込んで理解してください。
その後 architect エージェントとして Phase 0（06_agent_team_plan.md参照）を実行：
Expo+TypeScriptのモノレポを初期化し、CI・デザイントークン・CLAUDE.mdを整備してください。
完了したら reviewer エージェントに検収させてください。
```

### Phase 1：バックエンド基盤（backend / ai-pipeline 並行）— 目安2-3セッション

- backend: マイグレーション一式（05準拠）＋RLS＋quota-check
- ai-pipeline: generate-story / generate-image（モック画像プロバイダ含む）
- **DoD**: ローカルsupabaseでcurlから物語生成→DB保存まで通る。RLSテスト緑

### Phase 2：コアUI（mobile-ui / editor-canvas 並行）— 目安3-4セッション

- mobile-ui: S-01〜S-06, S-09〜S-12（エディタ以外全部）
- editor-canvas: S-07/S-08
- **DoD**: モックデータで全画面遷移が通る。エディタ60fps計測

### Phase 3：結線とPDF（全員）— 目安2-3セッション

- 生成フロー結線（S-04→S-05のRealtime進捗）、export-pdf実装、課金クォータUI
- **DoD**: 実機で「入力→生成→編集→PDF共有」のE2E（Maestro）が緑

### Phase 4：仕上げ（qa主導）— 目安2セッション

- エラー処理網羅・オフライン挙動・Sentry・パフォーマンス・ストア提出物（スクショ・プライバシー記載）
- **DoD**: クラッシュフリーでTestFlight/内部テスト配布可能

## 運用ルール

- 並行させるのは互いにファイルを共有しないエージェントのみ（例：backendとmobile-ui）。同一領域は直列
- 各エージェントの作業はタスクリスト（TaskCreate/TaskUpdate）で管理し、依存関係を張る
- 設計変更が必要になったら必ず design/ のmdを先に更新してから実装（設計書が常に正）
- セッションをまたぐ引き継ぎは docs/handoff.md に「完了・未完・次の一手」を残す
