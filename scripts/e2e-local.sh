#!/usr/bin/env bash
# Phase 1 DoD検証: 「ローカルでcurlから物語生成→DB保存まで通る」
#
# 前提: scripts/test-db.sh で準備済みのDB（authスタブ＋migrations適用済み）を
#       DATABASE_URL で指すこと。モックプロバイダを使うのでAPIキー不要。
#
# 流れ:
#   1. テストユーザー＋子どもプロフィールを投入
#   2. JWTを発行し、generate-story を Deno.serve で起動 → curl → books/pages/quotas を検証
#   3. generate-image を起動 → curl → 挿絵の保存（LOCAL_STORAGE_DIR）とstatus遷移を検証

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FUNCTIONS_DIR="$REPO_ROOT/supabase/functions"
: "${DATABASE_URL:?DATABASE_URL is required (run scripts/test-db.sh --keep first)}"

export JWT_SECRET="${JWT_SECRET:-local-e2e-secret}"
export STORY_PROVIDER=mock
export IMAGE_PROVIDER=mock
LOCAL_STORAGE_DIR="$(mktemp -d /tmp/ehontane-storage.XXXXXX)"
export LOCAL_STORAGE_DIR

DENO="${DENO:-npx deno}"
PORT=8000
BASE="http://127.0.0.1:$PORT"
SERVER_LOG="$(mktemp /tmp/ehontane-func.XXXXXX.log)"

USER_ID="00000000-0000-4000-8000-00000000e2e1"
PROFILE_ID="10000000-0000-4000-8000-00000000e2e1"

PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -qtA)

cleanup() {
  # setsidで独立プロセスグループにしているため、グループごと確実に停止する
  [ -n "${SERVER_PID:-}" ] && kill -- -"$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

start_function() {
  local name="$1"
  cd "$FUNCTIONS_DIR"
  # 注意: サーバ出力はログへ退避（stdoutパイプを握らせない）。setsidでPID=PGIDにする
  setsid $DENO run --quiet --allow-net --allow-env --allow-read --allow-write \
    "$name/index.ts" >>"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!
  cd "$REPO_ROOT"
  for _ in $(seq 1 100); do
    if curl -s -o /dev/null --max-time 2 "$BASE"; then return 0; fi
    sleep 0.3
  done
  echo "ERROR: $name did not start. server log:" >&2
  tail -20 "$SERVER_LOG" >&2
  exit 1
}

stop_function() {
  kill -- -"$SERVER_PID" 2>/dev/null || true
  # ポートが空くまで待つ（次のstart_functionが旧サーバに繋がる事故を防ぐ）
  for _ in $(seq 1 30); do
    if ! curl -s -o /dev/null --max-time 1 "$BASE"; then break; fi
    sleep 0.2
  done
  SERVER_PID=""
}

echo "==> fixture: user + child profile（再実行に備えて生成物を初期化）"
"${PSQL[@]}" <<SQL
insert into auth.users (id, email) values ('$USER_ID', 'e2e@example.com') on conflict do nothing;
insert into public.child_profiles (id, user_id, name, age, favorites)
values ('$PROFILE_ID', '$USER_ID', 'はなこ', 4, '{"きょうりゅう"}')
on conflict do nothing;
delete from public.books where user_id = '$USER_ID';
delete from public.quotas where user_id = '$USER_ID';
SQL

echo "==> mint JWT"
JWT="$(cd "$FUNCTIONS_DIR" && $DENO run --quiet -c "$FUNCTIONS_DIR/deno.json" --allow-env "$REPO_ROOT/scripts/dev/mint-jwt.ts" "$USER_ID")"

echo "==> start generate-story (mock provider)"
start_function generate-story

echo "==> curl generate-story"
RESPONSE="$(curl -s -w '\n%{http_code}' -X POST "$BASE" \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d "{\"child_profile_id\":\"$PROFILE_ID\",\"theme\":\"うちゅう\",\"page_count\":8,\"style_preset\":\"watercolor\"}")"
HTTP_CODE="$(echo "$RESPONSE" | tail -1)"
BODY="$(echo "$RESPONSE" | head -n -1)"
echo "    HTTP $HTTP_CODE"
echo "    $BODY" | head -c 300; echo

[ "$HTTP_CODE" = "200" ] || { echo "E2E FAIL: generate-story returned $HTTP_CODE"; exit 1; }
BOOK_ID="$(echo "$BODY" | sed -n 's/.*"book_id":"\([^"]*\)".*/\1/p')"
[ -n "$BOOK_ID" ] || { echo "E2E FAIL: no book_id in response"; exit 1; }
stop_function

echo "==> verify DB rows"
BOOKS=$("${PSQL[@]}" -c "select count(*) from public.books where id='$BOOK_ID' and user_id='$USER_ID' and status='generating' and origin='ai'")
PAGES=$("${PSQL[@]}" -c "select count(*) from public.pages where book_id='$BOOK_ID'")
STORY_PAGES=$("${PSQL[@]}" -c "select count(*) from public.pages where book_id='$BOOK_ID' and page_number between 1 and 8")
QUOTA_OK=$("${PSQL[@]}" -c "select (generation_credits_used = 1.0)::text from public.quotas where user_id='$USER_ID'")
[ "$BOOKS" = "1" ] || { echo "E2E FAIL: book row missing"; exit 1; }
[ "$PAGES" = "10" ] || { echo "E2E FAIL: expected 10 pages (cover+8+back), got $PAGES"; exit 1; }
[ "$STORY_PAGES" = "8" ] || { echo "E2E FAIL: expected 8 story pages, got $STORY_PAGES"; exit 1; }
[ "$QUOTA_OK" = "true" ] || { echo "E2E FAIL: expected quota used=1.0"; exit 1; }
echo "    books=1 pages=10 quota_used=1.0 ... OK"

echo "==> quota exceeded (4冊目で402)"
start_function generate-story
for i in 2 3; do
  CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE" \
    -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \
    -d "{\"child_profile_id\":\"$PROFILE_ID\",\"theme\":\"もり\",\"page_count\":8,\"style_preset\":\"crayon\"}")
  [ "$CODE" = "200" ] || { echo "E2E FAIL: ${i}冊目が$CODE"; exit 1; }
done
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE" \
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \
  -d "{\"child_profile_id\":\"$PROFILE_ID\",\"theme\":\"うみ\",\"page_count\":8,\"style_preset\":\"anime\"}")
[ "$CODE" = "402" ] || { echo "E2E FAIL: 4冊目は402のはず（実際: $CODE）"; exit 1; }
echo "    3冊まで200・4冊目402 ... OK"

echo "==> 未認証は401"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE" -H "Content-Type: application/json" -d '{}')
[ "$CODE" = "401" ] || { echo "E2E FAIL: 未認証が$CODE"; exit 1; }
stop_function

echo "==> start generate-image (mock provider)"
start_function generate-image

echo "==> curl generate-image（初回一括生成）"
CODE=$(curl -s -o /tmp/e2e-image-body.json -w '%{http_code}' -X POST "$BASE" \
  -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \
  -d "{\"book_id\":\"$BOOK_ID\"}")
echo "    HTTP $CODE $(head -c 200 /tmp/e2e-image-body.json)"
[ "$CODE" = "200" ] || { echo "E2E FAIL: generate-image returned $CODE"; exit 1; }
stop_function

echo "==> verify illustrations"
DONE=$("${PSQL[@]}" -c "select count(*) from public.pages where book_id='$BOOK_ID' and illustration_status='done'")
COMPLETE=$("${PSQL[@]}" -c "select count(*) from public.books where id='$BOOK_ID' and status='complete'")
FILES=$(find "$LOCAL_STORAGE_DIR/illustrations/$BOOK_ID" -name '*.png' 2>/dev/null | wc -l)
[ "$DONE" = "8" ] || { echo "E2E FAIL: expected 8 done pages, got $DONE"; exit 1; }
[ "$COMPLETE" = "1" ] || { echo "E2E FAIL: book should be complete"; exit 1; }
[ "$FILES" = "8" ] || { echo "E2E FAIL: expected 8 png files, got $FILES"; exit 1; }
echo "    done=8 complete=1 png=8 ... OK"

echo "==> E2E: ALL GREEN（curl→物語生成→DB保存→挿絵生成まで確認）"
