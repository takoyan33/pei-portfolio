# DB設計（Cloudflare D1）

更新日: 2026-12-29。migration `0001`〜`0021` 適用後の最終形を、migrationファイルとコードから読み取ってまとめたもの。本番D1の実データは確認していない（migrationとコードが正）。

関連ドキュメント:

- [管理API・認証のデータ設計](auth-admin-erd.md) — 認証方式と運用境界（本書は全テーブル・全カラム・制約の網羅が目的）
- [API v1設計書](api-v1-design.md) — リソースとテーブルの対応、API層のフィールド制約
- [デプロイ手順](../operations/deploy.md) — migrationの手動適用手順（自動デプロイでは適用されない）

## 構成

- DB名: `portfolio-contacts`、Binding名: `DB`
- DB Bindingを持つのは内部Worker（`pei-portfolio-internal`）のみ。公開GatewayはDBに直接接続せず、Service Binding経由で内部Workerへ転送する
- migrationは手書きSQL（`portfolio-be/migrations/`）。drizzle-kitは使っていない
- Drizzle定義は `portfolio-be/src/db.ts`。ただしCHECK制約と索引定義は含まない「読取用スキーマ」で、制約の正はmigration側
- 配列項目はJSON文字列、真偽値は0/1で保存し、API層で変換する
- コンテンツ系4テーブル（portfolios / profile_entries / profiles / skills）は `published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1))` を持ち、公開GETは `published=1` のみ返す
- 外部キーは `admin_sessions.user_id → admin_users.id` の1本のみ。他は独立テーブルで、作成者・更新時刻カラムはない（`updated_at` は意図的に未導入）

## ER図

```mermaid
erDiagram
  admin_users ||--o{ admin_sessions : "発行する"

  contacts {
    INTEGER id PK
    TEXT name
    TEXT email
    TEXT message
    TEXT created_at
    TEXT submission_id UK
  }
  portfolios {
    TEXT id PK
    TEXT title
    TEXT date
    TEXT summary
    TEXT tags "JSON配列"
    TEXT responsibilities "JSON配列"
    TEXT thumbnail "JSONオブジェクト"
    TEXT format
    TEXT body
    INTEGER published
  }
  profile_entries {
    TEXT id PK
    TEXT kind "history/career/license"
    TEXT start_date "YYYY-MM"
    TEXT end_date "YYYY-MM"
    TEXT title
    TEXT description
    INTEGER published
  }
  profiles {
    TEXT id PK
    TEXT content
    TEXT hobbies "JSON配列"
    TEXT favorite_foods "JSON配列"
    INTEGER published
  }
  skills {
    TEXT id PK
    TEXT category "front/back/infra/other"
    TEXT name
    INTEGER rating "0-4"
    TEXT description
    TEXT icon
    INTEGER work_experience "0/1"
    INTEGER personal_experience "0/1"
    INTEGER sort_order
    INTEGER published
  }
  admin_users {
    TEXT id PK
    TEXT email UK
    TEXT password_hash
    INTEGER disabled
    INTEGER created_at "epoch秒"
  }
  admin_sessions {
    TEXT token_hash PK
    TEXT user_id FK
    INTEGER expires_at "epoch秒"
    INTEGER created_at "epoch秒"
  }
  admin_login_attempts {
    TEXT key_hash PK
    INTEGER attempts
    INTEGER window_start "epoch秒"
  }
```

論理的な分類関係として、`profile_entries.kind` で経歴・職歴・資格の3リソース、`skills.category` でフロントエンド・バックエンド・インフラ・その他の4リソースに分割する単一テーブル方式を取る。`profiles` と `profile_entries` の間に参照関係はない。

## テーブル定義

### contacts（問い合わせ）

問い合わせフォームの受付。内部Workerが `submission_id` を冪等キーに `INSERT ... ON CONFLICT(submission_id) DO NOTHING` と内容照合をD1 batchで実行し、同IDで内容が違えば409を返す。日次Cronで受付から1年を過ぎた行を削除する。管理APIからは読めない。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | INTEGER | 不可 | — | PRIMARY KEY AUTOINCREMENT |
| name | TEXT | 不可 | — | DB制約なし。アプリ側: trim後1〜80字 |
| email | TEXT | 不可 | — | DB制約なし。アプリ側: email形式・254字以内 |
| message | TEXT | 不可 | — | DB制約なし。アプリ側: trim後10〜5000字 |
| created_at | TEXT | 不可 | CURRENT_TIMESTAMP | UTC文字列 `YYYY-MM-DD HH:MM:SS` |
| submission_id | TEXT | 可 | NULL | UNIQUE索引 `contacts_submission_id_unique`。アプリ側はUUID必須だがDBはNULL可・形式無制約 |

### portfolios（制作実績）

公開GET `/api/v1/portfolios[/:id]`（旧 `/api/portfolios` も併存）、管理CRUD対象。`tags` / `responsibilities` はJSON配列文字列、`thumbnail` はJSONオブジェクト文字列 `{src,alt,width,height}` で、読取時にValibotで検証する。並びは date の昇降順、id ASC（文字列比較）。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | TEXT | 不可 | — | PRIMARY KEY。実データは `'1'`〜`'9'`。アプリ側 `^[a-z0-9-]{1,100}$` |
| title | TEXT | 不可 | — | アプリ側 trim後1〜200字 |
| date | TEXT | 不可 | — | 形式制約なし。アプリ側でISO日付・実在日チェック。実データ `YYYY-MM-DD` |
| summary | TEXT | 可 | NULL | アプリ側500字以内 |
| tags | TEXT | 不可 | `'[]'` | JSON配列文字列。json_valid等のCHECKなし |
| responsibilities | TEXT | 不可 | `'[]'` | 同上 |
| thumbnail | TEXT | 可 | NULL | JSONオブジェクト文字列。CHECKなし |
| format | TEXT | 不可 | — | CHECK `format IN ('markdown','text')` |
| body | TEXT | 不可 | — | CHECK `length(body) <= 100000` |
| published | INTEGER | 不可 | 0 | CHECK 0/1 |

索引: `portfolios_public_date (published, date, id)`

### profile_entries（経歴・職歴・資格）

`kind` で3リソースに分割する。資格はAPIで `title`→`name`、`start_date`→`acquiredAt` に対応付ける。並びは start_date DESC、id ASC。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | TEXT | 不可 | — | PRIMARY KEY。実データ `history-1` 等 |
| kind | TEXT | 不可 | — | CHECK `kind IN ('history','career','license')` |
| start_date | TEXT | 不可 | — | CHECK: GLOB `YYYY-MM` 形式かつ月01〜12 |
| end_date | TEXT | 可 | NULL | CHECK: NULL可、非NULLなら `YYYY-MM`・月01〜12・`end_date >= start_date` |
| title | TEXT | 不可 | — | CHECK `length(trim(title)) BETWEEN 1 AND 200` |
| description | TEXT | 不可 | `''` | CHECK `length(description) <= 10000` |
| published | INTEGER | 不可 | 0 | CHECK 0/1 |

索引: `profile_public_kind_date (published, kind, start_date, id)`

### profiles（プロフィール本文）

紹介文・趣味・好きな食べ物。公開GET `/api/v1/profiles[/:id]`。実データは `id='pei'` の1件想定だが単一行制約はなく、複数公開時の選択規則は未決。表示名はDBに無くFE固定値。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | TEXT | 不可 | — | PRIMARY KEY |
| content | TEXT | 不可 | — | CHECK `length(content) <= 10000` |
| hobbies | TEXT | 不可 | `'[]'` | JSON配列文字列。CHECKなし |
| favorite_foods | TEXT | 不可 | `'[]'` | 同上 |
| published | INTEGER | 不可 | 0 | CHECK 0/1 |

索引: `profiles_public (published, id)`

### skills（スキル）

`category` で4リソースに分割する。一括GET `/api/v1/skills` もあり、FEトップはこちらを使う。`description` 先頭行「経験年数：◯年」をFEが分離表示する文字列規約がある。`icon` は `front/html5.svg` 等の相対パス。並びは sort_order ASC、id ASC。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | TEXT | 不可 | — | PRIMARY KEY。`front-1`、`front-void`、`other-atlassian` 等 |
| category | TEXT | 不可 | — | CHECK `category IN ('front','back','infra','other')` |
| name | TEXT | 不可 | — | CHECK `length(trim(name)) BETWEEN 1 AND 100`（管理APIは200字まで許容しDBより緩い） |
| rating | INTEGER | 不可 | — | CHECK `rating BETWEEN 0 AND 4`（実数もDBを通る。整数性はアプリ側） |
| description | TEXT | 不可 | `''` | CHECK `length(description) <= 2000` |
| icon | TEXT | 不可 | `''` | 形式制約なし。アプリ側 `^[a-z0-9/_-]+\.svg$` |
| work_experience | INTEGER | 不可 | 0 | 実務経験有（migration `0028`）。FEで「実務経験有」ラベル表示 |
| personal_experience | INTEGER | 不可 | 0 | 個人開発経験有（migration `0028`）。FEで「個人開発経験有」ラベル表示 |
| sort_order | INTEGER | 不可 | 0 | 範囲・一意制約なし |
| published | INTEGER | 不可 | 0 | CHECK 0/1 |

索引: `skills_public_order (published, category, sort_order, id)`

### admin_users（管理者）

管理API認証用。パスワードはPBKDF2-SHA-256（310,000反復、16バイトsalt）ハッシュのみ保存する。公開登録APIはなく、運用者がローカル生成ハッシュを登録する。本番は管理者未登録・管理API無効。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| id | TEXT | 不可 | — | PRIMARY KEY |
| email | TEXT | 不可 | — | UNIQUE。小文字正規化は登録スクリプト側（DBにCOLLATE NOCASE等はない） |
| password_hash | TEXT | 不可 | — | 形式はアプリ規約 `pbkdf2_sha256$<反復>$<salt hex>$<hash hex>` |
| disabled | INTEGER | 不可 | 0 | CHECK 0/1。1で既存セッションも即時拒否 |
| created_at | INTEGER | 不可 | `(unixepoch())` | epoch秒。contactsのTEXT時刻と方式が異なる |

### admin_sessions（管理セッション）

不透明トークン（乱数32バイト）のSHA-256ダイジェストのみ保存する。有効期限1時間。検証時は `admin_users` とJOINし期限・disabledを確認する。期限切れは日次Cronで削除する。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| token_hash | TEXT | 不可 | — | PRIMARY KEY |
| user_id | TEXT | 不可 | — | 外部キー `REFERENCES admin_users(id) ON DELETE CASCADE` |
| expires_at | INTEGER | 不可 | — | epoch秒 |
| created_at | INTEGER | 不可 | `(unixepoch())` | epoch秒 |

索引: `admin_sessions_user_expiry (user_id, expires_at)`

### admin_login_attempts（ログイン試行制限）

メール単位・接続元単位の両キー（SHA-256ハッシュ）で15分間に5回まで。成功時に該当キーを削除し、期限切れは日次Cronで削除する。個人情報は持たない。

| カラム | 型 | NULL | デフォルト | 制約・備考 |
| --- | --- | --- | --- | --- |
| key_hash | TEXT | 不可 | — | PRIMARY KEY |
| attempts | INTEGER | 不可 | 0 | CHECK `attempts >= 0` |
| window_start | INTEGER | 不可 | — | epoch秒 |

## seedデータ（migration適用後の件数）

| テーブル | 件数 | 内訳 |
| --- | --- | --- |
| portfolios | 9 | id `'1'`〜`'9'`、全件published=1 |
| profile_entries | 17 | history 3 / career 6 / license 8、全件published=1 |
| profiles | 1 | id='pei'、published=1 |
| skills | 27 | front 8 / back 6 / infra 4 / other 9、全件published=1 |
| contacts / admin_* | 0 | seedなし |

## migration履歴

種別: DDL=スキーマ変更 / seed=初期投入 / 更新=既存データ更新。ALTERは0004のみで、テーブル再作成はない。seedの冪等性はファイルごとに異なる（INSERT OR IGNORE / DO NOTHING / DO UPDATE / OR REPLACE が混在）ため、再適用時の挙動は各ファイルを確認すること。

| # | ファイル | 種別 | 内容 |
| --- | --- | --- | --- |
| 0001 | create_contacts | DDL | contacts作成 |
| 0002 | portfolios | DDL | portfolios作成＋索引 |
| 0003 | profile | DDL | profile_entries作成＋索引 |
| 0004 | contact_submission_id | DDL | contactsへ submission_id 追加＋UNIQUE索引（唯一のALTER） |
| 0005 | seed_profile | seed | profile_entries 17件 |
| 0006 | seed_portfolio_mitsubishi | seed | portfolios id='6' |
| 0007 | content_read | DDL | profiles・skills作成＋各索引 |
| 0008 | admin_auth | DDL | admin_users・admin_sessions・admin_login_attempts作成＋索引 |
| 0009 | public_profile | seed | profiles id='pei' 1件 |
| 0010 | seed_skills | seed | skills 24件 |
| 0011 | seed_portfolio_next_prisma | seed | portfolios id='7' |
| 0012 | seed_portfolios_1_to_5 | seed | portfolios id='1'〜'5' |
| 0013 | remove_migration_note_from_portfolio | 更新 | id='2' bodyから移行注記文を除去 |
| 0014 | seed_portfolio_ec_api | seed | portfolios id='8' |
| 0015 | add_void_codex_skills | seed | skills Void・Codex追加（計26件） |
| 0016 | update_cursor_claude_experience | 更新 | 経験年数表記更新（0021で上書き） |
| 0017 | portfolio_presentation | 更新 | id='1'〜'8' のtags等を一括UPDATE |
| 0018 | add_new_portfolio_site | seed | portfolios id='9'（計9件） |
| 0019 | update_profile_hobbies | 更新 | hobbiesを `["音楽鑑賞","観葉植物"]` へ |
| 0020 | update_new_portfolio_site_body | 更新 | id='9' のbody拡充・thumbnail寸法変更 |
| 0021 | sync_skills_from_neon | seed/更新 | skills 27件をNeon側現行値へ同期（Atlassian追加） |

## 注意点

- STRICTテーブルではないため型親和性のみで、形式・整数性の多くはアプリ層（Valibot）依存。例: `rating=2.5` はCHECKを通過する
- JSON文字列列（tags / responsibilities / thumbnail / hobbies / favorite_foods）に `json_valid()` チェックがなく、不正JSONが入ると公開GETが503になる。migration手書き時は特に注意
- 日付・時刻の方式が混在する: contacts.created_at はTEXT、admin系はepoch秒、portfolios.date は無制約TEXT、profile_entries はCHECK付き `YYYY-MM`
- 一意制約の不足: `skills(category, sort_order)` 等に一意制約はなく並びの重複が可能（id ASCでタイブレーク）。`profiles` の単一行性も未強制
- 長さ制約の不揃い: skills.name はDB 100字に対して管理APIは200字まで許容する
- 監査・履歴がない: コンテンツ系に作成・更新時刻がなく、変更履歴はmigrationファイル自体が正。管理APIで更新した内容はmigrationに残らないため、DB再構築時は失われる
- 0020の本文内文言「公開スキルは4分類24件」は0021後の27件と食い違う（データ本文の陳腐化）
