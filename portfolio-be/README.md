# portfolio-be

公開Hono Gatewayで問い合わせを検証し、Service Binding経由の非公開WorkerからD1に保存するバックエンドです。2026-12-08に本番反映し、公開GETを確認しました。[開発規約](CONTRIBUTING.md) / [全体構成](../docs/operations/cloudflare.md) / [反映記録](../docs/operations/deployment-2026-12-08.md)

## 本番URL

- APIオリジン: `https://api-pei-portflolio.harrier2070.workers.dev`
- [ヘルスチェック](https://api-pei-portflolio.harrier2070.workers.dev/api/health)
- 許可するFE: [ポートフォリオ](https://pei-portflolio.harrier2070.workers.dev)

## アーキテクチャ

```mermaid
flowchart LR
  F[ブラウザ] --> G[公開Gateway]
  G --> T[Turnstile]
  G -->|Service Binding| I[非公開Worker]
  I --> D[(D1)]
```

GatewayはDB Bindingを持ちません。内部Workerは問い合わせ保存、公開・管理コンテンツ処理、管理者認証を担当します。Queue・受信一覧API・管理画面・メール送信はありません。[無料枠での設計と移行・復旧手順](../docs/operations/cloudflare-network-resilience-plan.md) / [管理認証のER図](../docs/backend/auth-admin-erd.md)

## 使用ライブラリ

| ライブラリ・ツール                    | 用途                                       |
| ------------------------------------- | ------------------------------------------ |
| Hono                                  | HTTPルーティング・CORS・本文サイズ制限     |
| Valibot、@hono/standard-validator     | リクエスト検証                             |
| Drizzle ORM                           | 公開データ読取・スキーマ定義               |
| Cloudflare D1                         | 問い合わせ・コンテンツ・認証情報の永続保存 |
| Cloudflare Turnstile                  | サーバー側トークン検証                     |
| cf、@cloudflare/vite-plugin、Vite     | ローカル実行・ビルド・公開                 |
| TypeScript、@cloudflare/workers-types | 型チェック                                 |
| Biome、Vitest                         | Lint・整形・単体テスト                     |

解決バージョンは [pnpm-lock.yaml](pnpm-lock.yaml) を参照してください。

## 公開GET v1のローカル確認

旧[Rails API](https://github.com/takoyan33/next-portfolio-backend-posgre)の9リソースについて、一覧・詳細のGETをHonoへ移しました。URLは `/api/v1/portfolios`、`/api/v1/histories`、`/api/v1/jobs`、`/api/v1/licenses`、`/api/v1/profiles`、`/api/v1/front_skills`、`/api/v1/back_skills`、`/api/v1/infra_skills`、`/api/v1/other_skills` と、各 `/:id` です。公開済みの行だけを返し、一覧は `{items,total}` です。旧Railsの数値ID・`{status,data}`形式は現行D1に合わせて変更しています。FEは `/api/v1` を参照します。ブログはZenn連携のままです。

ローカルD1へ `0007_content_read.sql` を適用し、架空の表示確認データを投入します。サンプルSQLは本番用マイグレーションに含まれません。`portfolio-be/` 内から実行してください。

```sh
pnpm exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
bash scripts/seed-local-v1.sh
pnpm dev
```

`seed-local-v1.sh` はローカルD1ファイルを1件だけ検出して投入します。`sqlite3` コマンドが必要で、同じIDへの再投入はスキップします。本番D1には接続しません。例: `http://localhost:8787/api/v1/front_skills`、`http://localhost:8787/api/v1/portfolios/sample-v1-portfolio`。プロフィールとスキルもFEから公開GETで表示します。本番D1マイグレーション・デプロイは未実施です。

## セットアップ手順

Node.js 24.22以上の24系とpnpm 10.33.2を用意します。以下は `portfolio-be/` 内で実行してください。

```sh
pnpm install --frozen-lockfile
# 初回のみ。既存設定がある場合は上書きしない
cp .dev.vars.example .dev.vars
pnpm exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
pnpm dev
```

[http://localhost:8787/api/health](http://localhost:8787/api/health) で `{"status":"ok"}` を確認します。[FE](../portfolio-fe/README.md#セットアップ手順) を別ターミナルで起動し、ブラウザは `http://localhost:5173` から利用します。

このMacの専用環境では、リポジトリルートから `./pnpm-local --dir portfolio-be dev` でも起動できます。

### 環境設定

| 設定                 | ローカル                   | 本番                                              |
| -------------------- | -------------------------- | ------------------------------------------------- |
| DB Binding           | ローカルD1                 | portfolio-contacts                                |
| FE_ORIGIN            | `http://localhost:5173`    | 本番FEオリジン                                    |
| ADMIN_API_ENABLED    | `true`                     | `true`。緊急時は `false` へ戻して再デプロイで停止 |
| TURNSTILE_SECRET_KEY | `.dev.vars` の公式テスト値 | Cloudflare Secret                                 |

[vite.config.ts](vite.config.ts) の内部Workerはserve時にローカルDB ID、build時に本番DB IDを選択します。公開Gatewayの設定は [cloudflare.config.ts](cloudflare.config.ts) です。`D1_DATABASE_ID` をシェルで設定している場合は優先されるため、意図しない値が残っていないことを確認してください。

## API契約

制作実績・経歴・職歴・資格・プロフィール・スキルの公開GET v1、管理GET・POST・PATCH、管理者ログイン・トークン検証を追加しました。[API v1設計書](../docs/backend/api-v1-design.md)、[ER図と認証設計](../docs/backend/auth-admin-erd.md)、[OpenAPI定義](../docs/backend/openapi-v1.json) を参照してください。以下は既存の基本APIです。

管理用の一覧・詳細・作成・部分更新は9リソース分を用意し、非公開WorkerがBearerトークンと管理者の有効状態を確認してからD1を操作します。認証用D1テーブルは`0008_admin_auth.sql`、監査ログは`0024_admin_audit_logs.sql`で追加します。`ADMIN_API_ENABLED`は開発・本番とも`true`です。ログイン成功・失敗、ログアウト、作成・更新は、個人情報を含めない監査ログ（イベント種別・リソース・ID・ステータス）へベストエフォートで記録します。パスワードはPBKDF2-SHA-256 600,000回で保存し、旧310,000回のハッシュはログイン成功時に再ハッシュして移行します。

### 管理者のローカル初期登録

先にローカルD1へマイグレーションを適用します。その後、対話入力で12文字以上のパスワードを設定します。スクリプトはパスワードを画面へ表示せず、ハッシュを一時SQLファイル経由で**ローカルD1だけ**に登録します。メールアドレスは小文字へ正規化されます。

```sh
pnpm exec cf d1 migrations apply 1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
pnpm admin:create:local admin@example.com
```

管理者を登録しない状態ではログインは401です。ログインは`POST /api/v1/auth/login`に`{"email":"...","password":"..."}`を送り、`token`と`expiresAt`を受け取ります。以後は`Authorization: Bearer <token>`で`GET /api/v1/auth/validate`と`/api/v1/admin/{resource}`を呼びます。`POST /api/v1/auth/logout`でセッションを即時失効できます。トークンは1時間有効で、管理者を無効化すると即時に拒否されます。管理者パスワードやトークンをGit・ログへ記録しないでください。

### 管理者の本番初期登録

先に本番D1へmigrationを適用します（監査ログ用 `0024` を含む）。その後、対話端末で次を実行します。誤実行防止のため確認文字列 `production` の入力とパスワードの2回入力（画面非表示）が必須で、パスワードは引数・環境変数・パイプでは受け取りません。`--local` を付けないため本番D1（`46929903-d2a9-46a1-bc97-314e00bc9db9`）が対象です。同じメールアドレスが既に登録されている場合はUNIQUE制約で失敗し、上書きはしません。

```sh
pnpm exec cf d1 migrations apply 46929903-d2a9-46a1-bc97-314e00bc9db9 --dir ./migrations
pnpm admin:create:production admin@example.com
```

| メソッド・パス    | 成功時                                                |
| ----------------- | ----------------------------------------------------- |
| GET /api/health   | `200 { "status": "ok" }`                              |
| POST /api/contact | `201 { "message": "お問い合わせを受け付けました。" }` |

ヘルスチェックはWorkerの生存確認で、D1疎通確認ではありません。

問い合わせ情報は受付から1年を過ぎると日次CronでD1から削除します。削除手順と復元履歴の扱いは [Cloudflare運用文書](../docs/operations/cloudflare.md#問い合わせ情報の保存期間と削除) を参照してください。

問い合わせは `Content-Type: application/json` と許可されたOriginを必要とします。本文の上限は24,000バイトです。

```json
{
  "submissionId": "12345678-1234-4123-8123-123456789012",
  "name": "お問い合わせ者",
  "email": "person@example.com",
  "message": "制作物についてお聞きしたいことがあります。",
  "turnstileToken": "ブラウザで取得したトークン"
}
```

| 項目           | 制約                                                             |
| -------------- | ---------------------------------------------------------------- |
| submissionId   | UUID必須。同じ内容の再送では同じIDを使用                         |
| name           | trim後1〜80文字                                                  |
| email          | trim後、有効なメール形式・254文字以内                            |
| message        | trim後10〜5,000文字                                              |
| turnstileToken | 1〜2,048文字、Siteverify成功、本番hostname・action=contactと一致 |

失敗時は `{ "error": "表示用メッセージ" }`。400は入力・認証不正、403はOrigin不一致、409は同じIDでの内容不一致、413はサイズ超過、415はJSON以外、503は設定不足・認証サービスや保存処理の失敗です。

CORSは認証の代替ではありません。公式テストSecretのhostname/action例外はローカルオリジン設定時に限ります。問い合わせ本文やトークンはアプリログへ出力しません。

## 検証

```sh
pnpm format
pnpm typecheck
pnpm check
pnpm test
pnpm test:api
pnpm build
```

`pnpm test:api` は公開GET、管理者認証、9リソースの管理操作、問い合わせのAPIテストを実行します。認証・管理テストはインメモリSQLiteにマイグレーションを適用して検証します。PRとmainのCIでも専用ステップとして実行します。`pnpm build` は両Workerのdry-runとビルド出力のネットワーク設定検査です。公開は行いません。テスト用SQLite・モックと、CloudflareローカルD1への保存確認は別々に実施します。

## 本番への再公開

**初回の分離移行は [移行順序](../docs/operations/cloudflare-network-resilience-plan.md#本番反映の順序) に従い、DB移行→FE→内部Worker→Gatewayの順に反映してください。**

本プロジェクトのD1・Turnstile・Secretは作成済みです。通常の再公開ではDBを作り直しません。

```sh
pnpm exec cf auth login
pnpm run deploy
```

テーブル変更がある場合だけ、新規SQLを `migrations/` に追加し、ローカル検証後に本番へ適用します。

```sh
# 本番DBへ作用するため対象とSQLを確認して実行
pnpm exec cf d1 migrations apply \
  46929903-d2a9-46a1-bc97-314e00bc9db9 --dir ./migrations
```

Secretの変更時は、Git対象外の `.env.secrets.production` を更新して次を実行します。

```sh
pnpm exec cf deploy --secrets-file .env.secrets.production
```

別アカウントへ新規構築する場合はD1・Turnstileを作成し、DB ID、許可Origin、Secretを設定します。詳細は [Cloudflare構成](../docs/operations/cloudflare.md) を参照してください。

受信内容はCloudflareダッシュボードのD1で確認します。個人情報の保存期間と削除手順は [Cloudflare運用文書](../docs/operations/cloudflare.md#問い合わせ情報の保存期間と削除) を参照してください。GitHub Actionsはmainの検証成功後にBE・FEを公開します（APIトークンの登録が必要です）。

## ブログ・制作実績（追加実装）

ブログはZenn RSSを同期して一覧表示、制作実績はD1の公開データをGET APIから取得します。自由な本文はMarkdown／テキスト対応です。

[MSWの起動・Zenn同期・ローカルD1登録手順](../docs/frontend/content-development.md)を参照してください。公開GETと画面の本番確認結果は[反映記録](../docs/operations/deployment-2026-12-08.md)に記載しています。

## About・Contactの追加（2026-11-30）

プロフィールの経歴・職歴・資格GET APIと、問い合わせの入力→確認→完了を追加しました。MSWで実送信せずに確認できます。プロフィールには0003のマイグレーションが必要です。[設定・検証手順](../docs/frontend/content-development.md#aboutcontact2026-11-30追加)を参照してください。本番は未反映です。
