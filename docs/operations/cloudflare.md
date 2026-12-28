# Cloudflare構成とFE・BEの役割

> 2026-12-08: 公開Gateway→Service Binding→非公開D1 Workerの構成を本番反映しました。[本番反映記録](deployment-2026-12-08.md)と[ネットワーク設計](cloudflare-network-resilience-plan.md)を参照してください。以下の従来構成と区別してください。

このドキュメントは、2026年11月27日にセットアップした本リポジトリの実装と公開環境を説明します。

## 全体構成

ソースは1つのGitリポジトリで管理し、公開先はFEとBEで分けています。FEは作品・記事を表示し、BEは問い合わせを検証して保存します。現在の公開先はCloudflare Workersです。Cloudflare Pagesは使用していません。

```mermaid
flowchart LR
  subgraph Repo[GitHub: pei-portfolio]
    FECode[portfolio-fe<br/>React・Markdown]
    BECode[portfolio-be<br/>Hono・TypeScript]
  end
  FECode -->|Voidで静的生成・公開| FE[FE Worker<br/>Static Assets]
  BECode -->|cf deploy| BE[BE Worker<br/>問い合わせAPI]
  User[閲覧者のブラウザ] -->|ページ・CSS・JSを取得| FE
  User -->|POST /api/contact| BE
  User <-->|チャレンジ・トークン取得| TS[Cloudflare Turnstile]
  BE -->|Siteverifyで検証| TS
  BE -->|Drizzle経由で保存| DB[(Cloudflare D1<br/>portfolio-contacts)]
```

| 対象 | 名前・公開先 | 役割 |
| --- | --- | --- |
| FE Worker | [pei-portflolio](https://pei-portflolio.harrier2070.workers.dev) | トップ、作品、記事、フォーム画面の配信 |
| BE Worker | [api-pei-portflolio](https://api-pei-portflolio.harrier2070.workers.dev/api/health) | ヘルスチェック・問い合わせ受付 |
| D1 | `portfolio-contacts` | 問い合わせの永続保存 |
| Turnstile | `Pei Portfolio` / Managed | フォームのボット対策 |

Worker名の `portflolio` は設定済みの綴りを維持しています。

## FE：閲覧する画面を作る

`portfolio-fe/` はVoid・React・TypeScript・Tailwind CSS 4で構築しています。[void.config.ts](../../portfolio-fe/void.config.ts) の `output: "static"` により、ページをビルド時にHTMLへ変換します。

記事や作品の本文を読むためにBEやD1へ問い合わせる必要はありません。BEが利用できなくても、静的配信が正常なら作品紹介を閲覧できます。

```mermaid
flowchart LR
  MD[pages内のMarkdown] --> Build[Void / Vite build]
  React[Reactページ・CSS] --> Build
  Build --> HTML[静的HTML・CSS・JS]
  HTML --> Browser[ブラウザ]
  Browser --> Island[ContactFormのみ<br/>React Islandとして動作]
  Island --> API[別オリジンのBE API]
```

| ファイル | 内容 |
| --- | --- |
| [pages/index.island.tsx](../../portfolio-fe/pages/index.island.tsx) | トップページ・作品への導線・プロフィール |
| [pages/projects/portfolio.md](../../portfolio-fe/pages/projects/portfolio.md) | 作品詳細 |
| [pages/articles/](../../portfolio-fe/pages/articles/) | Markdownの技術記事と一覧 |
| [pages/contact.island.tsx](../../portfolio-fe/pages/contact.island.tsx) | 問い合わせページ |
| [src/components/ContactForm.tsx](../../portfolio-fe/src/components/ContactForm.tsx) | 入力検証、Turnstile、送信状態・結果表示 |
| [env.ts](../../portfolio-fe/env.ts) | 公開環境変数の宣言 |
| [deploy.env](../../portfolio-fe/deploy.env) | 本番ビルド用の公開値 |

フォームにはReact Hook FormとValibotを使用します。送信失敗時は入力を保持し、メッセージを表示します。Turnstileのトークンは送信後にリセットし、再取得します。

### FEの環境変数

| 変数 | 内容 | 秘密情報か |
| --- | --- | --- |
| `VITE_API_BASE_URL` | BEのオリジン | いいえ |
| `VITE_TURNSTILE_SITE_KEY` | ブラウザ用のSite Key | いいえ |
| `VITE_GITHUB_URL` | GitHubプロフィールへのリンク | いいえ |

これらはビルド成果物に埋め込まれます。値の変更後はFEの再ビルド・再公開が必要です。Secret Keyを `VITE_*` に設定してはいけません。

導入済みのVoid 1.12では、ローカル値は `.env` に置きます。`.env.local` や `.env.production` は使用しません。本番ビルドの公開値はシェル環境変数から渡します。`deploy-fe` が `deploy.env` を読み込んでこの処理を行います。

### FEのセキュリティヘッダー・キャッシュ・URL正規化

[void.config.ts](../../portfolio-fe/void.config.ts) の `routing` でまとめて設定します。`_headers` ファイルは使いません。Voidは `routing.headers` の規則をWorkerへ組み込み、静的アセットを含む全応答へ適用します。その代わり全リクエストがWorkerを通ります（静的アセットのWorkerバイパスは効きません）。ブラウザキャッシュで再訪時のリクエスト自体を減らすことで相殺します。

- `routing.alwaysUseHttps`: httpを308でhttpsへリダイレクトします（localhost除く）。
- `routing.trailingSlash`: 正規URLは末尾スラッシュ付きです。内部リンク・canonical・画面仕様書がすべてスラッシュ付きのため、配信側をそちらへ合わせました。スラッシュなしURLはスラッシュ付きへリダイレクトされます。ページは `about/index.html` のようなディレクトリ形式で生成されます。
- セキュリティヘッダー（全パス）: CSP、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: DENY`（CSPの `frame-ancestors 'none'` と併用）、HSTS（`max-age=31536000; includeSubDomains`、preloadなし）、COOP/CORP `same-origin`、`Permissions-Policy`（camera/microphone/geolocation/payment無効）。
- CSPは実測した外部読み込みだけを許可します。script/frameはTurnstile（`challenges.cloudflare.com`）、connectは公開APIオリジンとローカル開発用 `localhost:8787`、画像は同一オリジンと `data:` のみです。Noto Sans JPのGoogle Fonts読み込みのため、styleは `fonts.googleapis.com`、fontは `fonts.gstatic.com` も許可します。本文Markdownへ外部画像URLを書いても表示されません。styleだけはShikiのインラインstyleとTurnstileウィジェットの寸法指定のため `'unsafe-inline'` を許可し、script側は許可しません。`@void/md` のコードコピー用インラインscriptはsha256ハッシュで許可しているため、Void更新でそのscriptが変わったら `void.config.ts` のハッシュも更新してください（影響は該当ページのコピーボタンだけです）。
- キャッシュ: HTMLは `public, max-age=0, must-revalidate`（新しいハッシュ付きアセット参照を掴むため毎回再検証）、ハッシュ付きJS/CSS（`/assets/*.js`・`/assets/*.css`）は `public, max-age=31536000, immutable`、画像とfaviconは `public, max-age=604800, stale-while-revalidate=86400` です。画像は同名差し替え運用のため、差し替えの反映は最大で1週間遅れることがあります。急ぐ場合はファイル名を変えてください。`mockServiceWorker.js` は更新を拾えるよう `no-cache` です。

公開API（BE Gateway）は、公開GETの成功応答（200）だけ `Cache-Control: public, max-age=60, stale-while-revalidate=300` を返します。公開データはmigration・管理操作でしか変わらないため、再訪時のD1実行を減らす代わりに、更新反映が最大で60秒＋裏側再検証まで遅れることを許容します。エラー応答・問い合わせPOST・管理系・healthは `no-store` のままです。内部Workerは一律 `no-store` で、緩めるのは公開境界のGatewayだけです。共有キャッシュ（CDN）向けの `s-maxage` やCache APIは、無効化手段がないため入れていません。

## BE：入力を検証して保存する

`portfolio-be/` はHonoをCloudflare Worker上で実行します。[cloudflare.config.ts](../../portfolio-be/cloudflare.config.ts) がWorker名、D1、許可するFEオリジン、Secretを定義しています。

| ファイル | 内容 |
| --- | --- |
| [src/index.ts](../../portfolio-be/src/index.ts) | HTTP処理・CORS・Turnstile検証・保存 |
| [src/schema.ts](../../portfolio-be/src/schema.ts) | Valibotの入力制約 |
| [src/db.ts](../../portfolio-be/src/db.ts) | Drizzleのテーブル定義 |
| [migrations/0001_create_contacts.sql](../../portfolio-be/migrations/0001_create_contacts.sql) | D1テーブルの作成SQL |

### API

| メソッド・パス | 処理 | 成功時 |
| --- | --- | --- |
| `GET /api/health` | Workerの応答確認 | `200 { "status": "ok" }` |
| `POST /api/contact` | 入力とトークンを検証して保存 | `201 { "message": "お問い合わせを受け付けました。" }` |

ヘルスチェックはDBへの接続確認までは行いません。

問い合わせのリクエスト例：

```json
{
  "name": "お問い合わせ者",
  "email": "person@example.com",
  "message": "制作物についてお聞きしたいことがあります。",
  "turnstileToken": "ブラウザで取得したトークン"
}
```

`Content-Type: application/json` と許可された `Origin` が必要です。リクエスト本文は24,000バイトまで受け付けます。

| 項目 | 制約 |
| --- | --- |
| name | 前後の空白除去後、1〜80文字 |
| email | 前後の空白除去後、メール形式・254文字以内 |
| message | 前後の空白除去後、10〜5,000文字 |
| turnstileToken | 1〜2,048文字・サーバー検証に成功すること |

### 問い合わせの処理順

```mermaid
sequenceDiagram
  actor User as 閲覧者
  participant FE as ブラウザのフォーム
  participant TS as Turnstile
  participant BE as Hono Worker
  participant DB as D1
  User->>FE: 名前・メール・本文を入力
  FE->>TS: チャレンジを実行
  TS-->>FE: トークン
  FE->>FE: Valibotで入力を確認
  FE->>BE: POST /api/contact
  BE->>BE: サイズ・Origin・JSON・入力項目を検証
  BE->>TS: SecretとトークンでSiteverify
  TS-->>BE: success・hostname・action
  alt 検証成功
    BE->>DB: contactsへINSERT
    DB-->>BE: 保存完了
    BE-->>FE: 201 受付完了
    FE-->>User: 完了表示・入力をクリア
  else 検証失敗
    BE-->>FE: 400などのエラー
    FE-->>User: 入力を保持してエラー表示
  end
```

本番ではTurnstileの成功だけでなく、`hostname` がFEのホスト、`action` が `contact` であることも確認します。ローカル用公式テストSecretの例外は、FEオリジンがlocalhostまたは127.0.0.1の場合に限定しています。

| ステータス | 主な原因 |
| --- | --- |
| 400 | 入力・JSON・Turnstileトークンが不正 |
| 403 | Originが設定と不一致 |
| 413 | 本文のサイズ超過 |
| 415 | JSON以外のContent-Type |
| 503 | Secret・DBが未設定、認証サービスや保存処理の失敗 |

### D1とSecret

`DB` はWorkerからD1へ接続するバインディング名です。ブラウザにDB接続情報を渡しません。

`contacts` テーブルには `id`、`name`、`email`、`message`、`created_at` を保存します。トークンは保存せず、アプリケーションログに問い合わせ内容やトークンを出力しません。

### 問い合わせ情報の保存期間と削除

- 保存期限は受付日時（`created_at`）から1年。Cloudflare Cron Triggerを毎日UTC 0:00（日本時間9:00）に実行し、期限を過ぎた行をD1から削除します。判定はSQLiteの `datetime('now', '-1 year')` を使う暦上の1年です。
- Cronは公開Gateway Workerから非公開Workerを呼び、非公開WorkerだけがD1の `contacts` を削除します。削除用の公開APIはありません。ログは実行結果と削除件数のみで、問い合わせ内容・氏名・メールアドレスは記録しません。
- 不要になった情報や本人から削除の相談があった情報は、対象と必要性を確認して期限前に削除します。D1上で対象の `id` を確認し、対象を絞った `DELETE FROM contacts WHERE id = ?` を実行します。削除前後の対象件数を確認し、作業日時・対象ID・結果を問い合わせ本文を含めずに作業記録へ残します。
- 日次実行が失敗したらログの `stage=contact-retention` / `status=failed` を確認し、DB接続とWorkerの状態を調べて再実行します。D1 Time Travelで復元した際も、期限切れ行が戻り得るため削除処理を再実行します。
- D1 Time Travelの復元履歴には、行削除後もプラン所定の期間データが残り得ます。現在のCloudflareの仕様ではWorkers Freeは7日、Paidは30日です。独自のDBエクスポートを作った場合は、別途その保存先も削除対象にします。
- デプロイ時は `cf workers triggers deploy --prebuilt` でCron Triggerを適用します。2026-12-07に本番へ適用し、Trigger設定を確認しました。初回の日次実行ログは翌日確認します。

参照: [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)、[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。

受信内容はCloudflareダッシュボードのD1で確認します。公開の受信一覧API、管理画面、メール送信は実装していません。

`TURNSTILE_SECRET_KEY` はBEのCloudflare Secretに登録済みです。ローカル控えの `.env.secrets.production` はGit対象外です。

## ローカル開発と本番の違い

| 設定 | ローカル | 本番 |
| --- | --- | --- |
| FE | `http://localhost:5173` | `https://pei-portflolio.harrier2070.workers.dev` |
| BE | `http://localhost:8787` | `https://api-pei-portflolio.harrier2070.workers.dev` |
| D1 | ローカルエミュレーター | Cloudflareのportfolio-contacts |
| Turnstile | 公式テストキー | 本番ウィジェットのキー |
| FEの設定値 | `.env` | `deploy.env`をシェルへ読み込む |
| BEのSecret | `.dev.vars` | Cloudflare Secret |

BEはdevelopmentモードでローカルDB IDとlocalhostのOriginを選びます。`D1_DATABASE_ID` がシェルに設定されている場合は、その値が優先されます。

このMacでは、リポジトリルートから別ターミナルで起動します。

```sh
./pnpm-local --dir portfolio-be dev
./pnpm-local --dir portfolio-fe dev
```

`pnpm-local` はGit対象外の `.tools` にある専用Node・pnpmを使用します。他のマシンではNode 24.22以上の24系とpnpm 10.33.2を導入し、各パッケージ内で通常の `pnpm` を使用してください。

## デプロイと運用

```mermaid
flowchart TD
  Edit[FE・BEを編集] --> PR[Pull Request]
  PR --> CI[GitHub Actions<br/>型チェック・Lint・テスト・ビルド]
  CI --> Merge[mainへマージ]
  Merge --> MainCI[mainのCI成功]
  MainCI --> BE[内部Worker・Gateway・Cronを公開]
  BE --> FE[VoidでFEを公開]
  FE --> Check[公開URL・APIを確認]
```

### 通常の再公開

リポジトリルートで実行します。API契約を変更する場合は、既存FEとの互換性を確認してから公開してください。

```sh
# BE：登録済みSecretを維持して内部Worker・Gateway・Cronを公開
./pnpm-local --dir portfolio-be run deploy

# FE：本番の公開値を読み込んでビルド・公開
./deploy-fe
```

### mainマージ後の自動デプロイ

[CIワークフロー](../../.github/workflows/ci.yml) の検証ジョブが成功した `main` へのpushだけをデプロイします。Pull Requestではデプロイしません。BEの内部Worker → Gateway・Cron Trigger → FEの順に公開します。GitHub ActionsのリポジトリSecret `CLOUDFLARE_API_TOKEN` が必要です。Cloudflareの対象アカウントIDはワークフローに明示します。トークン未設定時はデプロイジョブを失敗させ、公開済みバージョンを維持します。

GitHubのリポジトリ設定から `Settings → Secrets and variables → Actions → New repository secret` へ進み、対象アカウントの既存Workersへデプロイできるトークンを `CLOUDFLARE_API_TOKEN` として登録します。APIトークンはリポジトリへコミットしません。権限と設定手順は [CloudflareのCI認証](https://developers.cloudflare.com/cf/ci/) を参照してください。

トークンは可能なら `pei-portflolio`、`api-pei-portflolio`、`pei-portfolio-internal` の3つの既存Workerだけを対象に `Workers Editor` を付けます。KV・R2・Pages・Containers・Agentsの書き込み権限は不要です。GitHub-hosted runnerの送信元IPは固定されないためIPフィルターは設定しません。有効期限を設けた場合は期限前に更新し、GitHub Secretを差し替えてからmainのデプロイで確認します。

### テーブル変更がある場合

SQLを `portfolio-be/migrations/` に追加し、ローカルで検証してから本番へ適用します。`--local` を付けるかどうかで対象が変わります。

```sh
# ローカル
./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local

# 本番：適用するSQLと対象DBを確認して実行
./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
  46929903-d2a9-46a1-bc97-314e00bc9db9 --dir ./migrations
```

### Secretを変更する場合

Git対象外の `.env.secrets.production` を更新し、BEパッケージを起点に読み込みます。

```sh
./pnpm-local --dir portfolio-be exec cf deploy --secrets-file .env.secrets.production
```

### URLを変更する場合

以下をまとめて更新します。

- FEの `deploy.env` にあるAPI URL。
- BEの `FE_ORIGIN`。
- Turnstileウィジェットの許可ホスト名。
- Worker名を変える場合はFE・BEのCloudflare設定。

## 確認済みの範囲と残作業

セットアップ時点で、FE・BEのビルド、17件の単体テスト、ローカルD1への問い合わせ保存を確認しています。本番ではトップ・作品詳細・問い合わせページのHTTP 200、APIヘルスチェック、不正トークンの400応答を確認しました。

実ブラウザから本番Turnstileを通した問い合わせ保存の確認は未実施です。運用開始時にフォームから送信し、D1に保存されることを確認してください。

CORSとOrigin確認は認証の代わりにはなりません。Turnstileはボット対策で、厳密なレート制限は未導入です。無料プランの利用枠内で運用する前提であり、料金や上限は利用時点のCloudflare契約・ダッシュボードで確認してください。

## 今後の設計案

[ネットワーク分離・耐障害性と実装計画](cloudflare-network-resilience-plan.md) に、非公開Worker、Queues、復旧手順の提案をまとめています。現行構成とは区別してください。

## ログの設計

[Cloudflareログ設計・実装計画](cloudflare-logging.md) を参照してください。ログ追加と本番設定の反映は未実施です。
