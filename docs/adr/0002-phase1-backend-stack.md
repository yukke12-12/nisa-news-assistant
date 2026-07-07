# ADR-0002: Phase 1 バックエンド実装の依存と判断

日付: 2026-07-07 / 決定者: backend / ai-pipeline（architect承認）

- **@anthropic-ai/sdk ^0.110**（Deno, npm:）… 物語生成・安全チェック。構造化出力は output_config.format（JSON schema）を使用。モデルは04指定の claude-sonnet-5（STORY_MODEL envで差し替え可）
- **zod ^3.25**（Deno, npm:）… Edge Functions入力検証（backendの鉄則）と物語出力の検証
- **postgres ^3.4（postgres.js, npm:）**… Edge Functions→DB直結（SUPABASE_DB_URL）。ローカルharness（素のPostgres）でも同一コードでE2Eできるようにするため supabase-js のPostgREST経由ではなく直結を採用。直結はRLSを通らないため、全クエリでuser_id所有チェックを必須とする
- **jose ^6**（Deno, npm:）… JWT検証（HS256）。本番はゲートウェイのverify_jwtが一次防衛、JWT_SECRET設定時は関数内でも署名検証（多層防御）
- **deno（npm devDependency, ルート）**… CI・ローカルでEdge Functionsのcheck/testを実行するため（コンテナにDocker/supabase CLIが無くても検証可能）
- **RLSテスト基盤**… pgTAPではなく素SQL（DOブロック＋RAISE）＋authスタブ（scripts/db/auth_stub.sql）。素のPostgres16とCIのpostgres serviceでそのまま実行でき、依存追加が不要なため
- **jsr.io不使用**… この開発環境のプロキシで403になるため、テストアサートは node:assert ラッパ（tests/asserts.ts）を使用
