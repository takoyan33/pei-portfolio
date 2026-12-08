#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
be_dir=$(cd -- "$script_dir/.." && pwd)
d1_dir="$be_dir/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject"

shopt -s nullglob
databases=("$d1_dir"/*.sqlite)
local_dbs=()
for database in "${databases[@]}"; do
  if [[ "$(basename -- "$database")" != "metadata.sqlite" ]]; then
    local_dbs+=("$database")
  fi
done
if [[ ${#local_dbs[@]} -ne 1 ]]; then
  echo "ローカルD1が1件である必要があります。検出: ${#local_dbs[@]}件" >&2
  exit 1
fi

for table in portfolios profile_entries profiles skills; do
  if [[ "$(sqlite3 "${local_dbs[0]}" "SELECT count(*) FROM sqlite_master WHERE type='table' AND name='$table'")" != "1" ]]; then
    echo "先にローカルD1へマイグレーションを適用してください。" >&2
    exit 1
  fi
done

sqlite3 "${local_dbs[0]}" < "$be_dir/samples/v1-public.sql"
echo "ローカルD1へ公開GET用サンプルデータを投入しました。"
