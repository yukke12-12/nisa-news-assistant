# supabase/

Supabaseのマイグレーション・Edge Functions。

- スキーマの正: [design/05_data_model.md](../design/05_data_model.md)
- 処理の正: [design/04_architecture.md](../design/04_architecture.md)

## 構成

```
supabase/
├ config.toml           … supabase CLI ローカル設定
├ migrations/           … スキーマ＋RLSポリシー＋Storage/Realtime（全テーブルRLS）
├ seed.sql              … ローカル開発用の最小シード
├ tests/                … RLSテスト（素SQL。scripts/test-db.sh で実行）
└ functions/
    ├ deno.json         … importsマップ・check/testタスク
    ├ _shared/          … 認証・DB・クォータ・契約(zod)・プロバイダ抽象
    ├ _prompts/         … プロンプトのバージョン管理（story.v1 / safety.v1 / styles.v1。変更時はスナップショット更新）
    ├ tests/            … Denoユニットテスト（契約・プロンプト・プロバイダ）
    ├ quota-check/      … クォータ残量照会（消費検証は _shared/quota.ts が全生成系の前段）
    ├ generate-story/   … Claude APIで物語生成＋安全チェック2段＋DB保存
    ├ generate-image/   … 挿絵生成（並列4・リトライ2・モデレーション→Storage→pages更新）
    └ export-pdf/       … Phase 3で実装（pdf-libで組版・面付け・透かし）
```

## ローカル検証（Docker不要）

```bash
# RLSテスト（一時Postgresクラスタを自動起動。rootの場合は su postgres -c で）
scripts/test-db.sh

# Edge Functionsの型チェック＋ユニットテスト
npx deno task -c supabase/functions/deno.json check
npx deno task -c supabase/functions/deno.json test

# E2E: curl→物語生成→DB保存→挿絵生成（モックプロバイダ・APIキー不要）
scripts/test-db.sh --keep   # DATABASE_URLが表示される
DATABASE_URL=... scripts/e2e-local.sh
```

supabase CLIがある環境では `supabase start` → `supabase functions serve` でも動作する（`supabase secrets set ANTHROPIC_API_KEY=...` で実プロバイダに切替）。

## 環境変数（Edge Functions）

| 変数 | 用途 |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API（本番必須。クライアントに埋め込まない） |
| `STORY_MODEL` | 物語生成モデル（既定: claude-sonnet-5） |
| `STORY_PROVIDER` | `mock` でモック物語（ローカル/CI） |
| `IMAGE_PROVIDER` | `mock`（既定。実プロバイダはPhase 3） |
| `JWT_SECRET` / `SUPABASE_JWT_SECRET` | JWT署名検証（設定時。未設定はゲートウェイ検証に依存） |
| `SUPABASE_DB_URL` / `DATABASE_URL` | DB直結（前者はEdge Runtimeが自動注入） |
| `LOCAL_STORAGE_DIR` | 設定時はStorageの代わりにローカルFSへ保存（harness用） |

## 鉄則

- 全テーブルにRLS。ポリシーなしのテーブルを作らない
- Edge Functionsは quota-check（consumeCredits）を必ず前段に。入力はzodで検証
- APIキーは環境変数のみ。クライアントに露出する値を常に疑う
- DB直結はRLSを通らない。**全クエリで user_id 所有チェックを書く**
- プロンプト変更時は `UPDATE_SNAPSHOTS=1` でスナップショットを更新し、差分をレビューする
