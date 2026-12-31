# バックエンド（portfolio-be）のディレクトリ構造

`portfolio-be/` は Hono + TypeScript の API で、Cloudflare Workers 上に2つの Worker として公開します。インターネットから到達できるのは公開 Gateway だけで、DB（Cloudflare D1）へ触れるのは公開URLを持たない内部 Worker だけです。フロントエンド側の構造は [フロントエンドのディレクトリ構造](../frontend/directory-structure.md) を参照してください。

この文書のツリーは主要なものだけを示します。`node_modules/`、`.cloudflare/` などの生成物・依存関係は省略しています（いずれも手で編集する場所ではありません）。

## ディレクトリツリー

```text
portfolio-be/
├── src/
│   ├── index.ts                  # 公開Gateway（api-pei-portflolio）。DB Bindingは持たない
│   ├── internal.ts               # 内部Worker（pei-portfolio-internal）。公開URL無効、D1 Bindingを持つ
│   ├── schema.ts                 # 問い合わせ入力の Valibot スキーマ
│   ├── db.ts                     # Drizzle ORM のテーブル定義（contacts / portfolios / profiles / skills 等）
│   ├── routes/
│   │   ├── v1-public.ts          # 公開GET API v1（/api/v1/... の読み取り）
│   │   ├── v1-admin.ts           # 管理API v1（認証・管理GET/POST/PATCH。本番でも有効）
│   │   ├── portfolios.ts         # 旧形式の制作実績GET（/api/portfolios）
│   │   └── profile.ts            # 旧形式の経歴・職歴・資格GET（/api/histories 等）
│   └── services/
│       ├── admin-auth.ts         # 管理者ログイン・ログアウト・セッション検証・期限切れ整理
│       ├── admin-audit.ts        # 管理APIの監査ログ記録（ベストエフォート）
│       └── content-admin.ts      # 管理APIのコンテンツCRUD（検証とD1操作）
├── migrations/                   # D1マイグレーション（0001〜0029。スキーマ＋初期データ投入）
├── content/
│   └── portfolio.json            # 制作実績の登録入力例（portfolio-sql.mjs の入力）
├── samples/
│   └── v1-public.sql             # ローカル表示確認専用のサンプル投入SQL（本番には入れない）
├── scripts/
│   ├── check-network.mjs         # ビルド成果物の権限分離チェック（build の一部）
│   ├── portfolio-sql.mjs         # content/portfolio.json から投入用SQLバッチJSONを生成
│   ├── seed-local-v1.sh          # ローカルD1へサンプルデータを投入
│   ├── create-admin-local.sh     # ローカル管理者の作成（admin:create:local）
│   ├── create-admin-production.sh # 本番管理者の作成（admin:create:production、確認入力付き）
│   └── create-admin-sql.mjs      # 管理者作成用SQLの生成（パスワードハッシュ化）
├── tests/                        # Vitestのテスト
├── cloudflare.config.ts          # 公開GatewayのWorker設定（Binding・環境変数・定期実行）
├── vite.config.ts                # 内部Worker（auxiliaryWorkers）とD1 Bindingの定義
├── vitest.config.ts              # テスト対象の指定
├── .dev.vars.example             # ローカル用 .dev.vars のサンプル（Turnstileテストキー）
├── biome.json / tsconfig.json    # Lint・整形 / 型チェック設定
├── package.json / pnpm-lock.yaml / pnpm-workspace.yaml
├── README.md                     # BEの起動・公開手順
└── CONTRIBUTING.md               # BE開発規約
```

## 各ディレクトリ・主要ファイルの役割

### src/（2つのWorkerと共通部品）

| ファイル | 役割 |
| --- | --- |
| `index.ts` | 公開 Gateway。CORS・セキュリティヘッダー・リクエストID付与、問い合わせの Origin／JSON／入力検証と Turnstile 検証、公開GETと管理APIの内部 Worker への中継、定期実行（期限切れ問い合わせ・認証情報の整理）。**DB Binding は持たない** |
| `internal.ts` | 内部 Worker。問い合わせの保存（受付IDによる重複防止）、期限切れ削除、各ルートのマウント。**D1 Binding（`DB`）を持つのはこちらだけ** |
| `schema.ts` | 問い合わせの Valibot スキーマ。`contactSchema`（Turnstile トークン付き、Gateway 用）と `storedContactSchema`（保存用、内部 Worker 用） |
| `db.ts` | Drizzle ORM のテーブル定義。`contacts`、`portfolios`、`profile_entries`、`profiles`、`skills`、`admin_users`、`admin_sessions`、`admin_login_attempts` |

### src/routes/（内部 Worker にマウントされるルート）

| ファイル | マウント先 | 役割 |
| --- | --- | --- |
| `v1-public.ts` | `/api/v1` | 公開GET。portfolios / histories / jobs / licenses / profiles / skills（分類別 `front_skills` 等を含む）の一覧・詳細。公開済み（published）のみ返す |
| `v1-admin.ts` | `/api/v1` | 管理API。`POST /auth/login`、`POST /auth/logout`、`GET /auth/validate`、`GET/POST/PATCH /admin/:resource`。セッション検証後に `services/content-admin.ts` を呼ぶ |
| `portfolios.ts` | `/api/portfolios` | 旧形式の制作実績GET（一覧・詳細）。v1 と併存する互換ルート |
| `profile.ts` | `/api` | 旧形式の `/api/histories`、`/api/job`、`/api/licenses` |

Gateway 側（`index.ts`）は、公開GETのパス一覧と管理APIのパス一覧を明示的に列挙して内部 Worker へ中継します。ここに無いパスは 404 になるため、**ルートを追加するときは内部 Worker のルート定義と Gateway の中継一覧の両方**を更新してください。

### src/services/

| ファイル | 役割 |
| --- | --- |
| `admin-auth.ts` | 管理者のパスワードハッシュ（PBKDF2）、ログイン試行制限、セッショントークンの発行・検証・期限切れ整理（`purgeAdminAuth`） |
| `content-admin.ts` | 管理APIの対象リソースごとの入力検証と、D1への一覧・取得・作成・更新 |

### migrations/

D1 のスキーマ変更と初期データ投入を、連番SQL（`0001`〜`0029`。`0027`は別PRで使用）で管理します。おおまかな内訳は次のとおりです。

| 範囲 | 内容 |
| --- | --- |
| `0001`〜`0004` | contacts（問い合わせ）作成、portfolios 作成、profile_entries 作成、受付ID（submission_id）の追加 |
| `0005`〜`0006` | 経歴・職歴・資格と制作実績の初期データ |
| `0007`〜`0009` | profiles / skills 作成、管理認証テーブル（admin_users 等）作成、公開プロフィール投入 |
| `0010`〜`0021` | スキル・制作実績・プロフィールの追加と更新（0021 はスキル27件の同期） |
| `0022`〜`0026` | 新ポートフォリオサイトの成果文・比較の更新、管理API監査ログ（0024）、誤字修正、管理API説明の更新 |
| `0027`〜`0029` | To You Design画像の更新、スキル実務/個人開発区分の追加、制作実績9・3をto-you-design側に同期 |

- 適用済み migration は書き換えず、変更は新規ファイル（連番_内容.sql、再実行可能な upsert）で追加します。
- 本番D1へは直接編集せず、ローカル検証後に migration を適用します。**自動デプロイでは migration は適用されません**（[デプロイ手順](../operations/deploy.md) 参照）。
- ローカル適用は README の手順（`cf d1 migrations apply ... --local`）を使います。

### その他

| 場所 | 役割 |
| --- | --- |
| `content/portfolio.json` | 制作実績1件分の登録入力例。`scripts/portfolio-sql.mjs` で検証して投入用SQLバッチJSONを生成する（自動ではDBへ送らない） |
| `samples/v1-public.sql` | ローカル表示確認専用の架空データ。本番D1の migrations には含めない |
| `scripts/check-network.mjs` | `pnpm build` の最後に実行。内部 Worker に公開URL・トリガーが無いこと、Gateway に D1 Binding が無いこと、内部 Worker に Turnstile Secret が無いことをビルド成果物で検証する |
| `scripts/seed-local-v1.sh` | ローカルD1へサンプルを投入する補助スクリプト |
| `scripts/create-admin-local.sh` / `create-admin-production.sh` / `create-admin-sql.mjs` | ローカル／本番管理者の作成。本番は確認文字列とパスワード2回入力が必須で、パスワードは対話入力のみ。ハッシュ化したSQLとして生成する |
| `tests/` | Vitestテスト（問い合わせ、冪等性、保持期限、公開GET、管理認証、管理CRUD、seed内容など） |
| `cloudflare.config.ts` | Gateway の設定。Service Binding `INTERNAL`、`CONTACT_ENABLED`、`ADMIN_API_ENABLED`（開発・本番とも true。緊急停止時は false）、`FE_ORIGIN`、Turnstile Secret、日次定期実行 |
| `vite.config.ts` | 内部 Worker を auxiliaryWorkers として定義。`workersDev: false`・`previewUrls: false`（公開URL無効）と D1 Binding `DB` はここで設定する |
| `.dev.vars.example` | ローカル用 Secret のサンプル（Cloudflare公式テストキー入り。本番では使わない） |

## データの流れ

### 全体像

```text
ブラウザ（FE）
   │  GET /api/v1/...（公開データ）／ POST /api/contact（問い合わせ）
   ▼
公開Gateway（src/index.ts、api-pei-portflolio）
   │  CORS・入力検証・Turnstile検証。DB Bindingなし
   │  Service Binding（INTERNAL）
   ▼
内部Worker（src/internal.ts、pei-portfolio-internal）
   │  公開URL無効（workersDev / previewUrls ともに false）
   │  D1 Binding（DB）
   ▼
Cloudflare D1
```

権限分離の要点は、公開入口である Gateway が DB へ直接触れず、DB を持つ内部 Worker には公開URLが無いことです。この分離は `scripts/check-network.mjs` がビルドのたびに検証します。設計背景は [ネットワーク設計・耐障害性](../operations/cloudflare-network-resilience-plan.md) を参照してください。

### 公開GET（制作実績・スキル・プロフィール等）

1. FE（ビルド時、または `/portfolio/detail/` の閲覧時）が `GET /api/v1/<resource>` を Gateway へ送る
2. Gateway は許可済みパスだけを Service Binding 経由で内部 Worker へ中継する（DBには触れない）
3. 内部 Worker の `routes/v1-public.ts` が D1 から公開済みデータだけを読み、`{ items, total }` 形式で返す

旧形式の `/api/portfolios`、`/api/histories`、`/api/job`、`/api/licenses` も同じ経路で中継され、`routes/portfolios.ts` / `routes/profile.ts` が応答します。

### 問い合わせ（POST /api/contact）

1. Gateway が Origin（`FE_ORIGIN` と一致）・Content-Type・JSON形式を確認し、`schema.ts` の `contactSchema` で入力を検証する
2. Gateway が Turnstile の Siteverify API でトークンを検証する（成功に加え、ホスト名と `contact` アクションを照合。ローカルでは公式テストキーのみ例外）
3. 検証を通ったら、トークンを除いた内容を Service Binding で内部 Worker の `/internal/contact` へ送る
4. 内部 Worker が `storedContactSchema` で再検証し、受付ID（submissionId）のユニーク制約で二重保存を防ぎながら D1 の `contacts` へ保存する。同じ受付IDで内容が違う場合は 409
5. 保存が完了してから成功（201）を返す。失敗時はFE側に入力が保持され、同じ受付IDで再送できる

個人情報やトークンはアプリケーションログへ出しません（Gateway のログはリクエストID・ステータス・所要時間のみ）。

### 管理API（本番でも有効）

認証・管理ルート（`/api/v1/auth/*`、`/api/v1/admin/*`）は**本番設定でも有効**です。`cloudflare.config.ts` の `ADMIN_API_ENABLED` は開発・本番とも `true` で、Gateway が Origin と本文サイズを確認して内部 Worker へ中継します。利用には本番D1への migration `0024`（監査ログ）適用と管理者登録（`pnpm admin:create:production`）が必要です。緊急時は `ADMIN_API_ENABLED=false` へ戻して再デプロイすれば Gateway が中継前に 503 を返して止められます（[管理認証・ER図](auth-admin-erd.md) 参照）。

有効な場合の流れは、Gateway が Origin と本文サイズを確認して中継し、内部 Worker（`routes/v1-admin.ts`）が D1 のセッションで認証してから `services/content-admin.ts` でCRUDを行います。

### 定期実行

Gateway には日次（`0 0 * * *`）の定期実行があり、内部 Worker 経由で保存から1年を過ぎた問い合わせを削除します。管理APIが有効な場合のみ、期限切れの認証セッション・ログイン試行記録も整理します。

## どこを触れば何が変わるか

| やりたいこと | 触る場所 | 注意 |
| --- | --- | --- |
| スキル・プロフィール・制作実績などの公開データを変える | `migrations/` に新規SQLを追加し、FE側スナップショット（`portfolio-fe/src/data/public-content.json` 等）も揃える | 本番反映は「migration適用 → FE再デプロイ」の順序が必要（下記） |
| 公開GETのレスポンス項目・並び順を変える | `src/routes/v1-public.ts`（旧形式は `portfolios.ts` / `profile.ts`） | FE側の Valibot スキーマ（`portfolio-fe/src/lib/`）とビルド時検証にも影響する |
| 新しい公開リソースを追加する | `src/routes/v1-public.ts` にルート追加＋ `src/index.ts` の中継パス一覧へ追加。テーブルが要れば `src/db.ts` と migration も | Gateway の一覧に無いパスは 404。両方そろえる |
| 問い合わせの入力項目・検証を変える | `src/schema.ts`（Gateway用・保存用の両スキーマ）と内部 Worker の保存処理（`src/internal.ts`）。あわせてFEの `portfolio-fe/src/lib/schema.ts` | FE・BE双方で同じ制約を持つ。DBカラムが増える場合は migration も必要 |
| Turnstile・CORS・受付可否を変える | `src/index.ts` と `cloudflare.config.ts`（`FE_ORIGIN` / `CONTACT_ENABLED` / Secret） | Secret の値はコードやドキュメントに書かない |
| 管理APIの対象・検証を変える | `src/routes/v1-admin.ts`、`src/services/content-admin.ts`、`src/index.ts` の中継一覧 | 本番でも有効なため、認証・監査ログへの影響を確認する |
| 管理者の認証方式・セッションを変える | `src/services/admin-auth.ts`、`src/db.ts` の認証テーブル、migration | [管理認証・ER図](auth-admin-erd.md) と整合させる |
| テーブル構成を変える | `src/db.ts`（Drizzle定義）と `migrations/` の新規SQL | 両方を同じ変更で揃える。適用済み migration は書き換えない |
| 問い合わせの保持期限を変える | `src/internal.ts` の `/internal/contacts/expire` と、必要なら `cloudflare.config.ts` の定期実行 | テストは `tests/contact-retention.test.ts` |
| Worker名・Binding・公開可否を変える | Gateway は `cloudflare.config.ts`、内部 Worker は `vite.config.ts` | 権限分離を壊すと `scripts/check-network.mjs` がビルドを落とす |
| ローカル確認用データを増やす | `samples/v1-public.sql`、`content/portfolio.json` | サンプルと本番データを混ぜない。samples は本番へ投入しない |

### 公開データを更新するときの順序（重要）

FEのトップ・About・制作実績一覧などは、ビルド時に公開APIを取得して静的コンテンツへ焼き込みます。そのため公開データの更新は次の順序で反映します。

1. `migrations/` に新規SQLを追加し、ローカルD1で検証する
2. FE側スナップショット（`portfolio-fe/src/data/public-content.json`、制作実績本文は `work-content.json` も）を同じ内容に更新する
3. 本番D1へ migration を適用する（自動デプロイでは適用されない。[デプロイ手順](../operations/deploy.md) 参照）
4. その後にFEを再デプロイする（ビルド時に新しいAPIの値が焼き込まれる）

migration の適用がFEデプロイより後になると、APIが新しくなっても表示は旧データのままです。その場合は migration 適用後にFEを再デプロイしてください。閲覧時取得の `/portfolio/detail/` はAPIの値がそのまま反映されます。

## 関連ドキュメント

- [フロントエンドのディレクトリ構造](../frontend/directory-structure.md) — 画面側の構成と焼き込みの仕組み
- [API v1設計書](api-v1-design.md) / [OpenAPI定義](openapi-v1.json) — 公開GET・管理APIの契約
- [管理認証・ER図](auth-admin-erd.md) — 認証とデータ設計
- [BE README](../../portfolio-be/README.md) / [BE開発規約](../../portfolio-be/CONTRIBUTING.md)
- [Cloudflare構成](../operations/cloudflare.md) / [ネットワーク設計・耐障害性](../operations/cloudflare-network-resilience-plan.md)
- [デプロイ手順](../operations/deploy.md) — migration適用とデプロイ順序
- [ログ設計](../operations/cloudflare-logging.md)
- [コンテンツ開発手順](../frontend/content-development.md) — 制作実績・スキルの登録更新手順
