#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  printf 'Usage: pnpm admin:create:local admin@example.com\n' >&2
  exit 1
fi

umask 077
admin_sql_file=$(mktemp)
trap 'rm -f "$admin_sql_file"; stty echo 2>/dev/null || true' EXIT HUP INT TERM
printf '管理者パスワード（12文字以上）: ' >&2
stty -echo
IFS= read -r admin_password
stty echo
printf '\n' >&2
printf '%s' "$admin_password" | node scripts/create-admin-sql.mjs "$1" > "$admin_sql_file"
unset admin_password
pnpm exec cf d1 execute 1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --file "$admin_sql_file" --local
