# supabase/

Supabaseのマイグレーション・Edge Functions置き場。**Phase 1（backend / ai-pipeline）で実装する。**

- スキーマの正: [design/05_data_model.md](../design/05_data_model.md)
- 処理の正: [design/04_architecture.md](../design/04_architecture.md)

## 構成（予定）

```
supabase/
├ migrations/          … スキーマ＋RLSポリシー（全テーブルRLS必須）
└ functions/
    ├ _prompts/        … プロンプトのバージョン管理（変更時はスナップショットテスト更新）
    ├ quota-check/     … 生成前のクォータ検証（全生成系の前段）
    ├ generate-story/  … Claude APIで物語生成＋安全チェック
    ├ generate-image/  … 画像生成API＋キャラ一貫性＋安全チェック
    └ export-pdf/      … pdf-libで組版・面付け・透かし
```

## 鉄則

- 全テーブルにRLS。ポリシーなしのテーブルを作らない
- Edge Functionsは quota-check を必ず前段に。入力はzodで検証
- APIキーは環境変数のみ。クライアントに露出する値を常に疑う
