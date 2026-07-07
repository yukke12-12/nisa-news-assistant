# えほんのたね (EhonTane)

子どもの名前・好きなものから、AIがその子だけの絵本（物語＋挿絵）を生成し、印刷用PDFとして出力するモバイルアプリ。

## 唯一の正（Single Source of Truth）

`design/` 配下の設計書が常に正。実装と食い違ったら**先に設計書を更新してから**実装する。

- `design/README.md` … 設計書インデックス（01コンセプト〜06チーム計画）
- `design/03_screens.md` … 画面ID（S-01〜S-12）とデザイントークンの正
- `design/04_architecture.md` … 技術構成・AI生成パイプラインの正
- `design/05_data_model.md` … DBスキーマ・RLS方針の正
- `design/06_agent_team_plan.md` … フェーズ計画・運用ルール

## リポジトリ構成

```
apps/mobile/       … Expo (React Native) + TypeScript。expo-router（ルートは03_screens.mdと1:1）
packages/shared/   … 共有型（05準拠・snake_case）とデザイントークン（tokens.ts）
supabase/          … マイグレーション・Edge Functions（Phase 1で実装）
design/            … 設計書（唯一の正）
docs/adr/          … 依存追加・設計判断の記録（1行でよい）
docs/handoff.md    … セッションをまたぐ引き継ぎ（完了・未完・次の一手）
.claude/agents/    … エージェント定義（architect / mobile-ui / editor-canvas / backend / ai-pipeline / qa / reviewer）
```

## コマンド（ルートで実行）

```bash
npm run lint             # 全ワークスペースのESLint
npm run typecheck        # 全ワークスペースのtsc --noEmit
npm test                 # 全ワークスペースのjest
npm run check:functions  # Edge Functionsのdeno check
npm run test:functions   # Edge Functionsのdenoユニットテスト
npm run test:db          # RLSテスト（素のPostgres16で実行。rootならsu postgres -cで）
npm run e2e              # curl→物語生成→DB保存のE2E（要DATABASE_URL、モックプロバイダ）
```

アプリ起動は `apps/mobile` で `npm run start`（Expo Dev Server）。
Edge Functionsの詳細（環境変数・ローカル検証手順）は `supabase/README.md`。

## 鉄則

- **色・角丸・フォントは `@ehontane/shared` の tokens 経由。ハードコード禁止**
- packages/shared の型は Supabase スキーマ（05_data_model.md）と常に一致させる
- APIキーをアプリに埋め込まない。AI呼び出しは全てEdge Functions経由（認証＋quota-check必須）
- 全テーブルにRLS。ポリシーなしのテーブルを作らない
- 依存を追加したら docs/adr/ に理由を1行残す
- 子ども向け配慮：タップ領域44pt以上、優しいアニメーション、恐怖・暴力表現の排除
- Expo SDK 57 系。API仕様は https://docs.expo.dev/versions/v57.0.0/ を参照

## フェーズゲート

各Phase終了時に reviewer エージェントの APPROVE と qa テスト緑が必須（06_agent_team_plan.md）。
