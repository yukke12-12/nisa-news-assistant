# 引き継ぎメモ（docs/handoff.md）

セッションをまたぐ引き継ぎはここに「完了・未完・次の一手」を追記する（新しいものを上に）。

---

## 2026-07-07 Phase 2（mobile-ui / editor-canvas / qa）

### 完了
- **全12画面（S-01〜S-12）実装、ルートは03の表と1:1**（app/配下）。全画面 loading/empty/error の3状態、色・角丸・フォントはtokens経由、タップ領域44pt以上
- **モックデータ層**: `src/data/repository.ts`（抽象）＋ `src/data/mock/`（インメモリ実装）。Phase 3で同IFのsupabase実装に差し替え
- **S-05プログレッシブ表示**: モックが700msごとに挿絵をdone化、react-queryポーリングで再現（Phase 3でRealtime購読へ）
- **S-07エディタ**: Skiaキャンバス背景＋要素レイヤ。ジェスチャ（移動/ピンチ/回転）はreanimated shared value、確定時のみZustandコミット。正規化座標(0-1)、undo/redo最大50、自動保存2秒デバウンス、前面/背面・反転・複製・削除、ページ追加、背景色5色
- **S-08素材ピッカー**: カテゴリタブ＋グリッド（モックは絵文字描画）
- **依存追加**（ADR-0003）: zustand/react-query/skia 2.6.2/reanimated 4.5.0/worklets 0.10.0/gesture-handler/Zen Maru Gothicフォント
- **検証緑**: lint・typecheck・jest 19件（エディタstore/モックrepo含む）・expo export（iOSバンドル4.3MB）

### 未完・注意
- **60fps実測は未実施**（実機/シミュレータが必要。実装は shared value 方式で60fps前提の構造）→ Phase 3で実機計測
- **エディタ要素の描画は暫定**（素材PNG未配信のため絵文字/RNビュー。Skia Imageでの本描画は素材配信後=Phase 3）
- ページ並べ替え・フォント切替/縦書き/ふりがな（F-04の残り）・S-07「さしかえ」（AI再生成0.1クレジット）はPhase 3
- S-09の共有シート起動は実PDF生成（export-pdf）結線後
- 認証はモック（S-12）。Supabase Auth結線はPhase 3

## 2026-07-07 Phase 1（backend / ai-pipeline / qa）

### 完了
- **マイグレーション3本**（05準拠・全7テーブル＋制約＋updated_atトリガ＋RLS＋Storageバケット＋pages Realtime）
- **RLSテスト緑**: `scripts/test-db.sh`（素のPostgres16＋authスタブで9観点検証。なりすましINSERT・quota改ざん・anon遮断など）
- **Edge Functions**: quota-check / generate-story / generate-image（`supabase/functions/`）
  - 入力はzod検証、認証はJWT（JWT_SECRET設定時は署名検証）
  - generate-story: 構造化出力＋パース失敗1回修復リトライ＋安全チェック別呼び出し（不合格は最大2回再生成）＋失敗時クレジット払い戻し
  - generate-image: プロバイダ抽象化（Phase 1はモック）・並列4・リトライ2・モデレーション→Storage→pages更新→全完了でbook complete
  - プロンプトは `_prompts/`（story.v1/safety.v1/styles.v1）でバージョン管理、スナップショットテストあり
- **Denoユニットテスト19件緑**、**E2E緑**: `scripts/e2e-local.sh`（curl→物語生成→DB保存→挿絵生成、quota 402、未認証401まで検証）
- **CI拡張**: functions（deno check/test）・db（RLSテスト）・e2e の3ジョブ追加
- packages/shared に api.ts（関数の入出力契約ミラー）追加

### reviewer検収結果: **APPROVE**（Critical/Major なし。Minor 6・Nit 6）
- 突合OK: マイグレーション=05全7テーブル一致 / パイプライン=04準拠 / contracts⇔api.tsミラー一致 / 全クエリにuser_id所有チェックあり / シークレット混入なし / 全検証（lint・typecheck・jest・deno 19件・RLS・E2E）reviewer自身の実行で緑
- 検収後に対応済み: text_styleの型不整合（05を更新→`Partial<TextStyle>`化、Minor#4）、プロンプトファイルの生制御文字をエスケープ表記化しgitで差分レビュー可能に（Minor#5）

### Phase 3までに必ず対応（reviewer持ち越し指摘）
- **レート制限（04: 生成系 10req/min）未実装**（Minor#1）— 実プロバイダ結線前に必須
- **ログの名前マスク処理（04）未対応**（Minor#2）— generate-storyの`console.warn(verdict.reasons)`に子どもの名前が混入し得る。Claude結線前に対応
- **挿絵の1024px正規化・512pxサムネ未対応**（Minor#3）— ImageStoreにサムネ保存の口を足す
- **JWT_SECRET未設定時はfail-open**（Minor#6）— 本番デプロイ手順でJWT_SECRET必須化チェックを入れる
- 表紙画像（books.cover_image_path）の生成経路が未設計（Nit#9）— どのPhaseで作るか設計書に明記を

### 未完・注意
- **実画像プロバイダは未実装**（Phase 3。IMAGE_PROVIDER=mock が既定。NotConfiguredImageProviderが設定漏れを検知）
- **Claude実呼び出しは未検証**（この環境にANTHROPIC_API_KEYなし。実キーでの動作確認は `supabase functions serve`＋`STORY_PROVIDER`未設定で）
- export-pdf はPhase 3
- Edge FunctionsはDB直結（postgres.js）でRLSを通らないため、**新規クエリでは必ずuser_id所有チェックを書く**（ADR-0002）
- この環境の制約: Dockerデーモンなし（supabase start不可）、jsr.io不達（node:assertラッパで代替）、`npx expo install`不可（ADR-0001）

### 次の一手
- Phase 2 開始（mobile-ui / editor-canvas 並行、06_agent_team_plan.md参照）
  - mobile-ui: S-01〜S-06, S-09〜S-12（モックデータで全画面遷移）
  - editor-canvas: S-07/S-08（react-native-skia、60fps計測）
  - 依存追加時は bundledNativeModules.json のバージョン指定で（ADR-0001）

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
