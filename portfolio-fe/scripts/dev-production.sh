#!/bin/sh
set -eu

# ローカルFEから、本番BE（本番D1に接続）を参照する起動モード。
# 問い合わせPOSTも本番へ送信されるため、確認目的以外では通常のdevを使う。
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
set -a
. "$ROOT/deploy.env"
set +a
export VITE_ENABLE_MSW=false
exec vite --host 127.0.0.1 --port 5173 --strictPort
