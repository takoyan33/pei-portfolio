# Hono コンテンツ API v1 設計書

状態: **公開GETを本番反映済み。認証・管理HTTPルートは本番で無効**。2026-12-08 時点。提供された「To You Design API」一覧と[旧Rails APIリポジトリ](https://github.com/takoyan33/next-portfolio-backend-posgre)を参考にした。本番D1に0007〜0009を適用し、FE・BEをデプロイした。[本番反映記録](../operations/deployment-2026-12-08.md)と[管理認証・ER図](auth-admin-erd.md)も参照。

各操作のリクエスト・レスポンス・認証条件は [OpenAPI 3.0.1 定義](openapi-v1.json) に記載する。公開GETの18操作と管理GET・POST・PATCHの36操作、認証2操作をHTTPとして実装済み。管理D1処理は [`content-admin.ts`](../../portfolio-be/src/services/content-admin.ts) を使用する。

### 管理APIの安全境界

管理用ルートは非公開Workerでセッションと管理者の状態をD1検証してから呼び出す。公開GatewayはService Binding経由でのみ転送する。未認証は401で拒否し、CORSやOrigin判定だけで管理ルートを開かない。

## 旧Rails APIからの移行範囲

旧リポジトリの [`config/routes.rb`](https://github.com/takoyan33/next-portfolio-backend-posgre/blob/main/config/routes.rb) は、histories、jobs、licenses、portfolios、front/back/infra/other skills、profiles の一覧・詳細・作成・更新を `/api/v1` に定義している。今回、9リソースの公開GETと認証付き管理GET・POST・PATCHをHonoへ移した。既存D1の契約を優先し、旧Railsの `{status,data}`、数値ID、HTML本文、4つのスキルテーブルはそのまま再現しない。旧 `posts` は、現行のブログがZenn記事を表示するため対象外。

| 旧Rails | 今回のHono/D1 |
| --- | --- |
| `histories` / `jobs` / `licenses` の別テーブル | `profile_entries` の `kind` で分類 |
| `profiles.content/hobby/license` | `profiles.content/hobbies/favorite_foods`。資格一覧は `licenses` から取得 |
| 分類別のスキルテーブル、`rank` 文字列 | `skills.category` と0〜4の `rating` |
| `portfolios.body_markdown` と従来のHTMLカラム | `portfolios.format/body` のMarkdown・テキスト |

サンプルは [ローカル専用SQL](../../portfolio-be/samples/v1-public.sql) で投入する。IDに `sample-v1-` を付け、画面確認用の架空データであることを明示する。本番用マイグレーションにはサンプル行を含めない。ローカルD1への投入手順は [BE README](../../portfolio-be/README.md#公開get-v1のローカル確認) を参照。

## 目的と判断

- 制作実績、経歴、職歴、資格、プロフィール本文、スキルを Hono API で取得・管理し、**Cloudflare D1 に永続保存**する。
- 既存の D1 と FE の契約を基準にする。旧 API の39操作は機能の参考とし、数値 ID、HTML 本文、旧レスポンスの形は引き継がない。
- 公開画面は公開済みデータだけを読み、作成・更新・下書き閲覧は認証済み管理者に限定する。誰でも登録できる `auth/register` は設けない。
- 問い合わせの `/api/contact` と、その1年保存・削除運用は別系統として維持する。

## 現状との差分

| 領域 | 現在 | v1 の設計 |
| --- | --- | --- |
| URL | 旧 `/api/...` も一部残る | FEは `/api/v1/...` を使用。管理用は `/api/v1/admin/...` |
| 制作実績 | D1 `portfolios` | 文字列IDで公開・管理の取得と作成・更新を実装 |
| 経歴・職歴・資格 | D1 `profile_entries` | `kind` で区別し、管理の取得と作成・更新を実装。`jobs` は `career` |
| プロフィール本文 | D1 `profiles` | FEの公開GET表示と管理の取得・作成・更新を実装 |
| スキル | D1 `skills` | FEの公開GET表示と4分類の管理操作を実装 |
| 認証 | 未導入 | 管理者ログイン・トークン検証を実装。管理者は運用手順で初期登録 |

既存の `docs/frontend/画面仕様書/admin.md` は過去の Next.js / Server Action 案で、現行 Void + React の実装仕様ではない。管理画面の着手時に別途改訂する。

## 構成とデータフロー

```mermaid
flowchart LR
  FE[公開FE / 将来の管理画面] --> G[公開Hono Gateway]
  G -->|Origin・本文サイズ・Service Binding| I[非公開Hono Worker]
  I --> D[(Cloudflare D1)]
  G -->|問い合わせ時のみ| T[Turnstile]
```

Gateway に D1 Binding を付けない。Gateway でOrigin、本文サイズ、CORSとログインのContent-Typeを確認する。非公開Workerで認証・認可、管理リクエストのContent-Type、入力値を確認し、パラメータ化したクエリでD1を読み書きする。内部Workerの公開URLは作らない。公開GETは `published = 1` のみを返し、管理GETは下書きも返す。

## API 契約

ベースパスは `/api/v1`。ID は既存 D1 と同じ**文字列**。レスポンスは既存 FE に合わせて一覧 `{ "items": [...], "total": 2 }`、詳細・作成・更新はリソース本体の JSON。作成は `201`、更新・取得は `200`。エラーは `{ "error": { "code": "...", "message": "..." } }`。`PATCH` は送信されたフィールドのみ更新し、空の本文や配列は明示的な更新として扱う。クライアントが送った `id` や管理外のフィールドは受け付けない。

### 公開 GET と管理操作

| リソース | 公開GET | 管理 GET | 管理 POST / PATCH | D1 |
| --- | --- | --- | --- | --- |
| 制作実績 | `/portfolios`, `/portfolios/{id}` | `/admin/portfolios`, `/admin/portfolios/{id}` | `/admin/portfolios`, `/admin/portfolios/{id}` | `portfolios` |
| 経歴 | `/histories`, `/histories/{id}` | `/admin/histories`, `/admin/histories/{id}` | 同左 | `profile_entries(kind=history)` |
| 職歴 | `/jobs`, `/jobs/{id}` | `/admin/jobs`, `/admin/jobs/{id}` | 同左 | `profile_entries(kind=career)` |
| 資格 | `/licenses`, `/licenses/{id}` | `/admin/licenses`, `/admin/licenses/{id}` | 同左 | `profile_entries(kind=license)` |
| プロフィール | `/profiles`, `/profiles/{id}` | `/admin/profiles`, `/admin/profiles/{id}` | 同左 | `profiles` |
| スキル | `/front_skills`, `/back_skills`, `/infra_skills`, `/other_skills` と各 `/{id}` | 各 `/admin/{分類}_skills` と `/{id}` | 同左 | `skills(category)` |

表中のパスはすべて `/api/v1` 以下。各リソースの公開GET 2操作と管理GET 2操作、管理POST・PATCH 2操作で、9リソース群（制作実績、経歴、職歴、資格、プロフィール、スキル4分類）計54操作となる。認証2操作を加えた **計56操作**を設計対象とする。旧APIの39操作から、非公開の管理GET（下書き閲覧）を追加し、公開GETと管理操作を分離した。今回、削除APIは範囲外。`published=false` への更新で公開を停止する。

### 認証

| 操作 | パス | 要件 |
| --- | --- | --- |
| ログイン | `POST /auth/login` | メール・パスワードを照合し、短命の Bearer token と有効期限・管理者情報を返す |
| 検証 | `GET /auth/validate` | 不透明なBearer tokenのダイジェスト・有効期限・管理者の有効状態をD1で確認する |

一般公開の `POST /auth/register` は設けない。初期管理者は、秘密情報をコミットしない手順でD1に一度だけ登録する。パスワードはPBKDF2-SHA-256でハッシュ化し、不透明なトークンはダイジェストだけをD1に保存する。トークンの有効期限は1時間。ログイン試行はメール単位と接続元単位の両方で15分間に5回までとし、失敗理由でアカウントの存在を推測できない文言にする。管理画面のトークン保持方法はFE設計時に決め、ブラウザの永続ストレージへ平文保存しない。公開GETにはトークンを要求しない。

### フィールド

| リソース | 主要フィールドと制約 |
| --- | --- |
| 制作実績 | `id`（1〜100文字の小文字英数字・ハイフン）、`title`、`date`（YYYY-MM-DD）、`summary?`、`tags: string[]`、`responsibilities: string[]`、`thumbnail?: {src,alt,width,height}`、`content: {format: "markdown" \| "text",body}`、`published`。本文は最大100,000文字。画像URLは許可したHTTPSホストまたはサイト内パスに限定 |
| 経歴・職歴 | `id`、`startDate`（YYYY-MM）、`endDate?`（YYYY-MM）、`title`、`description`（プレーンテキスト）、`published`。終了月は開始月以降 |
| 資格 | 同じ `profile_entries` を使用。APIでは `name`、`acquiredAt`、`published` を公開し、管理画面では `title`・`startDate` に対応付ける |
| プロフィール | `id`、`content`（Markdownまたはプレーンテキスト）、`hobbies: string[]`、`favoriteFoods: string[]`、`published`。資格は `licenses` から取得し、旧 `license` 自由入力の重複を避ける |
| スキル | `id`、`category`（`front` / `back` / `infra` / `other`）、`name`、`rating`（0〜4整数）、`description`、`icon`（許可したサイト内画像パス）、`workExperience`（実務経験有）、`personalExperience`（個人開発経験有）、`sortOrder`、`published`。旧 `rank: "A"` は採用しない |

`profiles` は当面1件を公開する想定だが、ID付きの操作を維持する。複数公開時の選択規則を実装前に決める。URLに使う文字列IDは既存の制作実績 `id=6` のような数値文字列も許容する。公開GETで存在しないIDと非公開IDは同じ404を返す。

## D1 変更

既存の `portfolios` と `profile_entries` は維持する。`0007_content_read.sql` で `profiles` と `skills`、`0008_admin_auth.sql` で認証用3テーブルを追加した。`skills` は4テーブルではなく、`category` 列で管理する。既存の制作実績と経歴は移し替えない。更新時刻 `updated_at` は現時点の公開API契約には含めない。

| テーブル | カラム案 | 制約・索引案 |
| --- | --- | --- |
| `profiles` | `id TEXT`, `content TEXT`, `hobbies TEXT`, `favorite_foods TEXT`, `published INTEGER` | `id` 主キー。配列は JSON として保存し、読取時に検証。公開行の索引を追加 |
| `skills` | `id TEXT`, `category TEXT`, `name TEXT`, `rating INTEGER`, `description TEXT`, `icon TEXT`, `work_experience INTEGER`, `personal_experience INTEGER`, `sort_order INTEGER`, `published INTEGER` | `id` 主キー。分類は4値、評価は0〜4、公開順は `(published, category, sort_order, id)` で索引 |
| `admin_users` | `id TEXT`, `email TEXT`, `password_hash TEXT`, `disabled INTEGER`, `created_at INTEGER` | `id` 主キー、正規化したメールを一意にする。平文パスワードは保存しない |
| `admin_sessions` | `token_hash TEXT`, `user_id TEXT`, `expires_at INTEGER`, `created_at INTEGER` | ダイジェストを主キーとし、管理者に外部キーで紐づける |
| `admin_login_attempts` | `key_hash TEXT`, `attempts INTEGER`, `window_start INTEGER` | メール・接続元のハッシュをキーに試行制限を記録 |
| `admin_audit_logs` | `id INTEGER`, `event_type TEXT`, `resource TEXT`, `resource_id TEXT`, `status INTEGER`, `created_at INTEGER` | ログイン成功・失敗、ログアウト、作成・更新の監査。個人情報は保存せず、記録失敗でも本処理は止めない（migration `0024`） |

プロフィール本文とスキルの説明文は、D1に保存する原文とFEで描画したHTMLを分離する。Markdownを許す項目は描画時に危険なHTMLを無効化し、旧サイトのHTML文字列をそのまま表示しない。IDの変更は参照URLに影響するため、管理APIの `PATCH` では許可しない。

サンプルスキルとプロフィールはローカル専用SQLへ分離した。ユーザーが提供した本番プロフィール・経歴と、画面確認用のサンプルを混同しない。資格や職歴の既存行を重複 INSERT しない。新しいマイグレーションはローカル D1 で検証済み。本番適用前にバックアップとロールバック手順を用意する。

## 入力・エラー・運用

- JSON のみ受け付け、入力スキーマで長さ・日付・URL・配列数・分類を検証する。管理APIへの認可は CORS や Origin 判定だけに依存しない。
- `400` 不正JSON、`401` 未認証、`403` 権限不足、`404` 対象なし、`409` ID競合、`413` 本文超過、`415` JSON以外、`422` 値の検証失敗、`429` ログイン試行過多、`503` D1利用不可。内部エラーやSQLを利用者へ返さない。
- D1への書き込みはプレースホルダーでバインドする。同じIDの再作成は409。更新は対象行がなければ404。複数列更新が失敗した場合は一部反映させない。
- ログには request ID・ルート種別・ステータス・処理時間だけを記録し、認証ヘッダー、パスワード、本文、個人情報は記録しない。
- 管理操作は `Cache-Control: no-store`。公開 GET のキャッシュ方針は公開停止の即時反映と合わせて決める。

## 導入順と完了条件

1. 公開GETの `/api/v1` とFEの参照先移行。**ローカル実装済み**。
2. `profiles`・`skills` のマイグレーションとローカル専用サンプルを追加。**本番未適用**。
3. `0008_admin_auth.sql`、初期管理者のローカル登録手順、ログイン・検証・試行制限を追加。**ローカル実装済み**。
4. 管理GET・POST・PATCHを認証付きHTTPルートへ接続。**ローカル実装済み**。管理画面は対象外。
5. 管理APIは本番でも有効（`ADMIN_API_ENABLED=true`）。ログイン・ログアウト（セッション失効）・監査ログ（migration `0024`、個人情報を含めないベストエフォート記録）を備える。本番利用開始はmigration `0024` 適用、管理者初期登録（`pnpm admin:create:production`）、マージ（自動デプロイ）の順を推奨する。緊急時は `ADMIN_API_ENABLED=false` へ戻して再デプロイで停止する。

各段階で日本語名のテストを追加する。公開GETは未公開行を返さないこと、管理GETは認証なしで拒否すること、作成・部分更新・競合・不正入力・D1障害・権限境界を確認する。FEは画面幅を変えて表示崩れと操作を確認する。公開前に本番D1へマイグレーションを適用する順序を確認し、実行結果を記録する。
