# 設計書インデックス — えほんのたね

本フォルダの設計書がプロジェクトの唯一の正（Single Source of Truth）。実装と食い違いが出たら、先にここを更新してから実装する。

| ファイル | 内容 |
| --- | --- |
| [01_concept.md](01_concept.md) | コンセプト設計：アプリ名・ターゲット・提供価値・収益モデル・成功指標 |
| [02_features.md](02_features.md) | 機能要件：MVP（F-01〜F-07）・v1.1・将来構想・非機能要件 |
| [03_screens.md](03_screens.md) | 画面設計：S-01〜S-12・遷移フロー・デザイントークン |
| [04_architecture.md](04_architecture.md) | 技術構成：スタック・AI生成パイプライン・PDF生成・セキュリティ |
| [05_data_model.md](05_data_model.md) | データモデル：テーブル定義・Storageバケット・RLSポリシー方針 |
| [06_agent_team_plan.md](06_agent_team_plan.md) | エージェントチーム計画：チーム構成・Phase 0〜4・運用ルール |

エージェント定義の実体は [`.claude/agents/`](../.claude/agents/) 配下。
