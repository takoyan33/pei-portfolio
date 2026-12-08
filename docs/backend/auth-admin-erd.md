# 管理API・認証のデータ設計

更新日: 2026-12-08。認証テーブルの本番D1適用とWorkerデプロイは完了。管理者は未登録で、管理APIは本番設定で無効。[本番反映記録](../operations/deployment-2026-12-08.md)を参照。

## 要件と完了条件

- 管理者がメールアドレスとパスワードでログインし、期限付きBearerトークンを取得・検証できる。
- 公開GETは従来どおり認証不要。9リソースの管理GET（下書きを含む）・POST・PATCHは有効な管理者トークンを要求する。
- 認証と管理D1操作は非公開Workerで行う。公開GatewayはOriginと本文サイズを確認し、Service Bindingで転送する。Content-Typeはログイン時にGateway、管理リクエストでは認証後に非公開Workerで確認する。
- 失敗時は401・404・409・413・415・422・429・503を区別し、認証情報や本文をログへ出さない。
- CIでログイン、期限切れ、無効化、試行制限、認証なしの拒否、9リソースの管理操作をテストする。
- 本番D1へ認証テーブルを適用しても、管理者登録と管理API有効化は別作業とする。

## 構成

```mermaid
flowchart LR
  Client[管理クライアント] -->|Bearer / JSON| GW[公開Hono Gateway]
  GW -->|Service Binding| IW[非公開Hono Worker]
  IW -->|資格情報・トークン検証| DB[(D1)]
  IW -->|認証成功時のみ| Content[管理コンテンツ処理]
  Content --> DB
```

トークンは暗号学的乱数32バイトの不透明な値。D1にはSHA-256ダイジェストだけを保存し、有効期限は発行から1時間。管理操作ごとにセッションと管理者の有効状態をD1で再確認する。パスワードはPBKDF2-SHA-256（310,000反復、16バイトのランダムsalt）で保存する。平文パスワードとトークンをD1・ログ・Gitに残さない。ログイン試行はメールアドレス単位と接続元単位の両方で、15分間に5回までとし、期限切れの試行記録・セッションは日次Cronで削除する。

## ER図

```mermaid
erDiagram
  admin_users ||--o{ admin_sessions : "発行する"
  admin_users {
    TEXT id PK
    TEXT email UK
    TEXT password_hash
    INTEGER disabled
    INTEGER created_at
  }
  admin_sessions {
    TEXT token_hash PK
    TEXT user_id FK
    INTEGER expires_at
    INTEGER created_at
  }
  admin_login_attempts {
    TEXT key_hash PK
    INTEGER attempts
    INTEGER window_start
  }
  portfolios {
    TEXT id PK
    TEXT title
    TEXT date
    TEXT body
    INTEGER published
  }
  profile_entries {
    TEXT id PK
    TEXT kind
    TEXT start_date
    TEXT title
    INTEGER published
  }
  profiles {
    TEXT id PK
    TEXT content
    INTEGER published
  }
  skills {
    TEXT id PK
    TEXT category
    TEXT name
    INTEGER published
  }
  contacts {
    INTEGER id PK
    TEXT submission_id UK
    TEXT email
    TEXT message
    TEXT created_at
  }
```

`admin_sessions.user_id`だけが外部キー。管理者とコンテンツには現時点で所有関係を作らない。`profile_entries.kind`は`history`/`career`/`license`、`skills.category`は`front`/`back`/`infra`/`other`。これらはそれぞれ1テーブルを分類して9つのAPIリソースとして公開する。図は主要カラムを示し、全カラムと制約は`portfolio-be/migrations/`を正とする。`contacts`は管理APIから読み取れない。

## 運用境界

初期管理者は公開登録APIを使わず、運用者がローカルでパスワードハッシュを生成してD1に登録する。本番DBへの登録・マイグレーションは明示依頼後に実施する。`ADMIN_API_ENABLED`は開発時だけ`true`、本番では`false`を初期値とする。これによりmainの自動デプロイ後も、0008未適用の本番D1を管理APIや認証情報の日次整理から参照しない。有効化は本番マイグレーションと管理者登録後の別変更で行う。トークン紛失時は再ログインする。管理者無効化で既存セッションも直ちに拒否する。今回のAPIにはログアウト・削除API・管理画面は含めない。
