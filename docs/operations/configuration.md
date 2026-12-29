# 環境変数・Secret一覧

変数の置き場所と、変更後に再デプロイが必要かどうかを一望するための一覧です。値そのもの（特にSecret）はここに書きません。

## FE（portfolio-fe）

`VITE_*` はビルド成果物に埋め込まれる公開情報です。Secret Keyを入れてはいけません。変更したらFEの再ビルド・再デプロイが必要です。

| 変数名 | 用途 | 置き場所 | 公開／秘密 |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | APIの接続先。未設定だと問い合わせフォームは準備中表示 | `deploy.env`／シェル環境変数 | 公開 |
| `VITE_TURNSTILE_SITE_KEY` | TurnstileのSite Key | `deploy.env`／シェル環境変数 | 公開 |
| `VITE_GITHUB_URL` | GitHubプロフィールURL。未設定では非表示 | `.env` 等 | 公開 |
| `VITE_ENABLE_MSW` | 開発時のMSW有効化（`"true"`で有効） | `.env` 等 | 公開 |
| `ZENN_USERNAME` | Zenn同期スクリプトの対象ユーザー | 実行時のシェル環境変数 | 公開 |
| `ZENN_SYNC_STRICT` | Zenn同期の厳格モード（`"1"`で有効） | 実行時のシェル環境変数 | 公開 |

## BE（portfolio-be）

設定は `portfolio-be/cloudflare.config.ts` でコード管理しています。変更したらBEの再デプロイが必要です。

| 変数名 | 用途 | 置き場所 | 公開／秘密 |
| --- | --- | --- | --- |
| `CONTACT_ENABLED` | 問い合わせ受付の有効／無効 | `cloudflare.config.ts` | 公開 |
| `ADMIN_API_ENABLED` | 管理APIの有効／無効。無効時はGatewayが503で遮断 | `cloudflare.config.ts` | 公開 |
| `FE_ORIGIN` | CORSで許可するFEオリジン（単一） | `cloudflare.config.ts` | 公開 |
| `TURNSTILE_SECRET_KEY` | TurnstileのSecret Key | Cloudflare Secret（ローカルは `.dev.vars`） | 秘密 |
| `INTERNAL` | 内部WorkerへのService Binding | `cloudflare.config.ts` | 公開 |

## CI・デプロイ（GitHub Actions）

| 変数名 | 用途 | 置き場所 | 公開／秘密 |
| --- | --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflareへのデプロイ認証 | GitHub Secret | 秘密 |
| `CLOUDFLARE_ACCOUNT_ID` | CloudflareアカウントID | GitHub Secret／変数 | 秘密扱い |

## Secretの扱い

- SecretはGitHub Secret／Cloudflare Secret／Git対象外ファイル（`.dev.vars` 等）でのみ管理し、リポジトリ・手順書・ログに残さない
- ローテーションしたら、旧Secretが無効になる前に新しい値でデプロイし、問い合わせ送信など影響範囲を確認する
- ローカル開発では公式テスト値を使い、本番Secretをローカルに持ち込まない

デプロイ手順の詳細は[デプロイ手順](deploy.md)を参照してください。
