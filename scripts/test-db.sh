#!/usr/bin/env bash
# RLSテストランナー — Phase 1 DoD「RLSテスト緑」を検証する。
#
# 使い方:
#   scripts/test-db.sh                    # 一時Postgresクラスタを起動して実行（要: postgres 16バイナリ）
#   DATABASE_URL=postgres://... scripts/test-db.sh   # 既存DBに対して実行（CI: services.postgres）
#   scripts/test-db.sh --keep             # 実行後もクラスタを残す（e2e用。停止は pg_ctl stop）
#
# 手順: authスタブ適用 → supabase/migrations/*.sql を順に適用 → supabase/tests/*.test.sql 実行

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEEP="${1:-}"

find_pg_bin() {
  if command -v initdb >/dev/null 2>&1; then
    dirname "$(command -v initdb)"
    return
  fi
  for d in /usr/lib/postgresql/*/bin; do
    if [ -x "$d/initdb" ]; then echo "$d"; return; fi
  done
  echo "ERROR: postgres binaries (initdb) not found" >&2
  exit 1
}

if [ -z "${DATABASE_URL:-}" ]; then
  PG_BIN="$(find_pg_bin)"
  WORKDIR="$(mktemp -d /tmp/ehontane-pg.XXXXXX)"
  export PGDATA="$WORKDIR/data"
  SOCKET_DIR="$WORKDIR/socket"
  PORT=55433
  mkdir -p "$SOCKET_DIR"

  echo "==> initdb ($PGDATA)"
  "$PG_BIN/initdb" -D "$PGDATA" -U postgres --auth=trust >/dev/null

  echo "==> start postgres (port $PORT)"
  "$PG_BIN/pg_ctl" -D "$PGDATA" -l "$WORKDIR/pg.log" \
    -o "-p $PORT -k $SOCKET_DIR -c listen_addresses=127.0.0.1" start >/dev/null

  if [ "$KEEP" != "--keep" ]; then
    trap '"$PG_BIN/pg_ctl" -D "$PGDATA" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$WORKDIR"' EXIT
  fi

  "$PG_BIN/createdb" -h "$SOCKET_DIR" -p "$PORT" -U postgres ehontane_test
  export DATABASE_URL="postgres://postgres@127.0.0.1:$PORT/ehontane_test"
  echo "==> DATABASE_URL=$DATABASE_URL"
fi

PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q)

echo "==> apply auth stub"
"${PSQL[@]}" -f "$REPO_ROOT/scripts/db/auth_stub.sql"

echo "==> apply migrations"
for f in "$REPO_ROOT"/supabase/migrations/*.sql; do
  echo "    - $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done

echo "==> apply seed"
"${PSQL[@]}" -f "$REPO_ROOT/supabase/seed.sql"

echo "==> run tests"
for f in "$REPO_ROOT"/supabase/tests/*.test.sql; do
  echo "    - $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done

echo "==> DB tests: ALL GREEN"
if [ "$KEEP" = "--keep" ]; then
  echo "==> cluster kept: DATABASE_URL=$DATABASE_URL (stop: $PG_BIN/pg_ctl -D $PGDATA stop)"
fi
