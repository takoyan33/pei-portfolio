#!/bin/sh
# 本番D1へ初期管理者を登録する。誤実行防止のため、対話端末でのみ動き、
# 確認文字列の入力とパスワードの2回入力を必須とする。
# パスワードは対話入力のみ（引数・環境変数・パイプでは受け取らない）。
# --localを付けないため本番D1（46929903-d2a9-46a1-bc97-314e00bc9db9）が対象。
set -eu

if [ "$#" -ne 1 ]; then
  printf 'Usage: pnpm admin:create:production admin@example.com\n' >&2
  exit 1
fi

if [ ! -t 0 ]; then
  printf '本番管理者の作成は対話端末でのみ実行できます。\n' >&2
  exit 1
fi

printf '本番D1（46929903-d2a9-46a1-bc97-314e00bc9db9）へ管理者 %s を登録します。\n' "$1" >&2
printf '続行する場合は production と入力してください: ' >&2
IFS= read -r confirmation
if [ "$confirmation" != "production" ]; then
  printf '確認文字列が一致しないため中止しました。\n' >&2
  exit 1
fi

umask 077
admin_sql_file=$(mktemp)
trap 'rm -f "$admin_sql_file"; stty echo 2>/dev/null || true' EXIT HUP INT TERM
printf '管理者パスワード（12文字以上）: ' >&2
stty -echo
IFS= read -r admin_password
printf '\nもう一度入力してください: ' >&2
IFS= read -r admin_password_confirm
stty echo
printf '\n' >&2
if [ "$admin_password" != "$admin_password_confirm" ]; then
  printf 'パスワードが一致しないため中止しました。\n' >&2
  exit 1
fi
unset admin_password_confirm
printf '%s' "$admin_password" | node scripts/create-admin-sql.mjs "$1" > "$admin_sql_file"
unset admin_password
# 同じメールアドレスが既に登録されている場合はUNIQUE制約で失敗し、上書きはしない。
pnpm exec cf d1 execute 46929903-d2a9-46a1-bc97-314e00bc9db9 --file "$admin_sql_file"
printf '本番D1へ管理者を登録しました。ログイン確認を行ってください。\n' >&2
