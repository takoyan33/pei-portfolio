# portfolio-be

Hono Workerで問い合わせを検証し、Drizzle経由でCloudflare D1に保存するバックエンドです。[開発規約](CONTRIBUTING.md) / [全体構成](../docs/cloudflare.md)

## 本番URL

- APIオリジン: `https://api-pei-portflolio.harrier2070.workers.dev`
- [ヘルスチェック](https://api-pei-portflolio.harrier2070.workers.dev/api/health)
- 許可するFE: [ポートフォリオ](https://pei-portflolio.harrier2070.workers.dev)

## アーキテクチャ

```mermaid
flowchart LR
  F[ブラウザのフォーム] --> A[Hono Worker]
  A --> V[サイズ・Origin・JSON・Valibot検証]
  V --> T[Turnstile Siteverify]
  T -->|成功・hostname・action確認| S[Drizzle]
  S --> D[(D1: contacts)]
  D -->|保存完了| OK[201を返す]
```

現在のAPIは公開Workerで、D1へ同期保存します。内部Workerの非公開化・Queues・冪等な再送処理は [今後の実装計画](../docs/cloudflare-network-resilience-plan.md) で、まだ導入していません。受信一覧API、管理画面、メール送信もありません。

## 使用ライブラリ

| ライブラリ・ツール                    | 用途                                   |
| ------------------------------------- | -------------------------------------- |
| Hono                                  | HTTPルーティング・CORS・本文サイズ制限 |
| Valibot、@hono/standard-validator     | リクエスト検証                         |
| Drizzle ORM                           | D1への保存・スキーマ定義               |
| Cloudflare D1                         | 問い合わせの永続保存                   |
| Cloudflare Turnstile                  | サーバー側トークン検証                 |
| cf、@cloudflare/vite-plugin、Vite     | ローカル実行・ビルド・公開             |
| TypeScript、@cloudflare/workers-types | 型チェック                             |
| Biome、Vitest                         | Lint・整形・単体テスト                 |

解決バージョンは [pnpm-lock.yaml](pnpm-lock.yaml) を参照してください。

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

| 設定                 | ローカル                   | 本番               |
| -------------------- | -------------------------- | ------------------ |
| DB Binding           | ローカルD1                 | portfolio-contacts |
| FE_ORIGIN            | `http://localhost:5173`    | 本番FEオリジン     |
| TURNSTILE_SECRET_KEY | `.dev.vars` の公式テスト値 | Cloudflare Secret  |

[cloudflare.config.ts](cloudflare.config.ts) はdevelopmentでローカルDB ID、それ以外で本番DB IDを選択します。`D1_DATABASE_ID` をシェルで設定している場合は優先されるため、意図しない値が残っていないことを確認してください。

## API契約

| メソッド・パス    | 成功時                                                |
| ----------------- | ----------------------------------------------------- |
| GET /api/health   | `200 { "status": "ok" }`                              |
| POST /api/contact | `201 { "message": "お問い合わせを受け付けました。" }` |

ヘルスチェックはWorkerの生存確認で、D1疎通確認ではありません。

問い合わせは `Content-Type: application/json` と許可されたOriginを必要とします。本文の上限は24,000バイトです。

```json
{
  "name": "お問い合わせ者",
  "email": "person@example.com",
  "message": "制作物についてお聞きしたいことがあります。",
  "turnstileToken": "ブラウザで取得したトークン"
}
```

| 項目           | 制約                                                             |
| -------------- | ---------------------------------------------------------------- |
| name           | trim後1〜80文字                                                  |
| email          | trim後、有効なメール形式・254文字以内                            |
| message        | trim後10〜5,000文字                                              |
| turnstileToken | 1〜2,048文字、Siteverify成功、本番hostname・action=contactと一致 |

失敗時は `{ "error": "表示用メッセージ" }`。400は入力・認証不正、403はOrigin不一致、413はサイズ超過、415はJSON以外、503は設定不足・認証サービスや保存処理の失敗です。

CORSは認証の代替ではありません。公式テストSecretのhostname/action例外はローカルオリジン設定時に限ります。問い合わせ本文やトークンはアプリログへ出力しません。

## 検証

```sh
pnpm format
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

`pnpm build` は `cf deploy --dry-run` です。公開は行いません。モックを使った単体テストと、ローカルD1への保存確認は別々に実施します。

## 本番への再公開

本プロジェクトのD1・Turnstile・Secretは作成済みです。通常の再公開ではDBを作り直しません。

```sh
pnpm exec cf auth login
pnpm exec cf deploy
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

別アカウントへ新規構築する場合はD1・Turnstileを作成し、DB ID、許可Origin、Secretを設定します。詳細は [Cloudflare構成](../docs/cloudflare.md) を参照してください。

受信内容はCloudflareダッシュボードのD1で確認します。個人情報の保存期間と削除手順を運用に合わせて設定してください。GitHub Actionsは検証のみで、自動公開は行いません。

## ブログ・制作実績（追加実装）

ブログはZenn RSSを同期して一覧表示、制作実績はD1の公開データをGET APIから取得します。自由な本文はMarkdown／テキスト対応です。

[MSWの起動・Zenn同期・ローカルD1登録手順](../docs/frontend/content-development.md)を参照してください。新画面・APIはローカル実装済みで、本番反映は未実施です。

## About・Contactの追加（2026-11-30）

プロフィールの経歴・職歴・資格GET APIと、問い合わせの入力→確認→完了を追加しました。MSWで実送信せずに確認できます。プロフィールには0003のマイグレーションが必要です。[設定・検証手順](../docs/frontend/content-development.md#aboutcontact2026-11-30追加)を参照してください。本番は未反映です。
