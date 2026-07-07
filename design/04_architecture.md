# 04. 技術構成

## スタック選定

| レイヤ | 技術 | 選定理由 |
|---|---|---|
| モバイル | **Expo (React Native) + TypeScript** | iOS/Android同時開発、EAS Buildでストア提出まで一気通貫、Claude Codeとの相性が良い |
| ルーティング | expo-router | ファイルベースで03_screens.mdのルートと1:1対応 |
| 状態管理 | Zustand + React Query | エディタのローカル状態はZustand、サーバ状態はReact Query |
| キャンバス | react-native-skia | 60fpsの素材編集・ページサムネイル描画 |
| バックエンド | **Supabase**（Auth / Postgres / Storage / Edge Functions） | BaaSでMVPを最速化。RLSで子どもデータ保護 |
| AI（物語） | Claude API（claude-sonnet-5） | 日本語の物語品質・年齢別語彙調整・安全性 |
| AI（挿絵） | 画像生成API（gpt-image-1想定、抽象化レイヤで差し替え可能に） | スタイル一貫性はプロンプトテンプレート＋キャラクターシートで担保 |
| PDF | Edge Function上で pdf-lib（Deno） | 300dpi面付け・フォント埋め込みをサーバ側で安定処理 |
| 課金 | RevenueCat | ストア課金の抽象化 |
| 監視 | Sentry (RN + Edge) | クラッシュ・生成失敗率の計測 |

**方針：APIキーは絶対にアプリに埋め込まない。** AI呼び出し・PDF生成は全てEdge Functions経由（認証必須・クォータ検査つき）。

## システム構成図

```
[Expo App]
   │  Supabase JS SDK (Auth / RLS付きDB / Storage)
   ▼
[Supabase]
   ├ Postgres（books, pages, profiles, quotas…→ 05_data_model.md）
   ├ Storage（illustrations/, exports/, assets/）
   └ Edge Functions
       ├ generate-story    … Claude APIで物語生成＋安全チェック
       ├ generate-image    … 画像生成API＋キャラ一貫性＋安全チェック
       ├ export-pdf        … pdf-libで組版・面付け・透かし
       └ quota-check       … 生成前のクォータ検証（全生成系の前段）
```

## AI生成パイプライン

### 物語生成（generate-story）
1. 入力検証（名前・テーマの持ち込みテキストをサニタイズ、プロンプトインジェクション対策）
2. Claudeへ構造化出力を要求：
   ```json
   {
     "title": "...",
     "character_sheet": { "appearance": "...", "personality": "..." },
     "pages": [ { "page": 1, "text": "...", "illustration_prompt": "..." } ]
   }
   ```
   - システムプロンプトで規定：対象年齢別語彙 / 1ページ40〜80字 / 起承転結 / 恐怖・暴力・広告的表現の禁止
3. 安全チェック（別プロンプトでClaudeに年齢適合性を審査させる2段構え）
4. DBへ下書き保存 → クライアントへ返却（この時点で本文が読める）

### 挿絵生成（generate-image）
1. `character_sheet` ＋ ページごとの `illustration_prompt` ＋ スタイルプリセットを合成
2. ページごとに並列生成（同時4、リトライ2回、失敗ページはプレースホルダ＋後から再生成ボタン）
3. 生成画像をモデレーションAPIでチェック → Storageへ保存（1024px、表示用に512pxサムネも）
4. Realtimeでクライアントに完了通知（S-05のプログレッシブ表示）

### スタイル一貫性の担保
- スタイル4種はそれぞれ固定のスタイルプロンプト＋ネガティブ指定を持つプリセットとして管理
- 主人公の見た目は character_sheet を全ページのプロンプトに前置
- 将来の画像モデル差し替えに備え、`ImageProvider` インターフェースで抽象化

## PDF生成（export-pdf）
1. ブックデータ（ページ順・テキスト・画像URL・レイアウト座標）を取得
2. pdf-libで判型に組版：表紙 → 本文 → 裏表紙（奥付）。フォントはNoto系＋選択フォントを埋め込み
3. オプションで中綴じ面付け（ページ順再配置）
4. 無料プランは透かし描画 → Storageの `exports/` に保存 → 署名付きURL（24h）を返却

## セキュリティ・プライバシー
- RLS：全テーブル `user_id = auth.uid()` を基本ポリシーに
- 子どもの個人情報（名前・年齢）は物語生成リクエスト時のみ送信、ログにマスク処理
- Storageは全バケット非公開、署名付きURLのみ
- Edge Functionsはレート制限（ユーザーあたり生成系 10req/min）

## コスト試算（1冊 = 12ページ）
| 項目 | 概算 |
|---|---|
| 物語生成（Claude） | 〜3円 |
| 挿絵12枚 | 〜40円 |
| 合計 | **〜45円/冊**（目標50円以下を満たす） |

## 開発・運用
- モノレポ構成：`apps/mobile` ＋ `supabase/functions` ＋ `packages/shared`（型共有）
- CI：GitHub Actions（lint / typecheck / unit test / EAS Build preview）
- 環境：dev（ローカルsupabase）/ staging / prod
