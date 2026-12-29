# 管理API・認証のデータ設計

更新日: 2026-12-29。認証テーブルの本番D1適用とWorkerデプロイは完了（[本番反映記録](../operations/deployment-2026-12-08.md)）。管理APIは本番でも有効化し、ログアウト・監査ログ・PBKDF2 600,000回化を追加した。利用開始には本番D1へのmigration `0024`（監査ログ）適用と管理者登録（`pnpm admin:create:production`）が必要。

## 要件と完了条件

- 管理者がメールアドレスとパスワードでログインし、期限付きBearerトークンを取得・検証・失効（ログアウト）できる。
- ログイン成功・失敗、ログアウト、管理APIの作成・更新を、個人情報を含めない監査ログへ記録する（記録失敗でも本処理は止めない）。
- 公開GETは従来どおり認証不要。9リソースの管理GET（下書きを含む）・POST・PATCHは有効な管理者トークンを要求する。
- 認証と管理D1操作は非公開Workerで行う。公開GatewayはOriginと本文サイズを確認し、Service Bindingで転送する。Content-Typeはログイン時にGateway、管理リクエストでは認証後に非公開Workerで確認する。
- 失敗時は401・404・409・413・415・422・429・503を区別し、認証情報や本文をログへ出さない。
- CIでログイン、期限切れ、無効化、試行制限、認証なしの拒否、9リソースの管理操作をテストする。
- 管理APIは本番でも有効。緊急時は `ADMIN_API_ENABLED=false` へ戻して再デプロイすればGatewayで止められる。

## 構成

```mermaid
flowchart LR
  Client[管理クライアント] -->|Bearer / JSON| GW[公開Hono Gateway]
  GW -->|Service Binding| IW[非公開Hono Worker]
  IW -->|資格情報・トークン検証| DB[(D1)]
  IW -->|認証成功時のみ| Content[管理コンテンツ処理]
  Content --> DB
```

トークンは暗号学的乱数32バイトの不透明な値。D1にはSHA-256ダイジェストだけを保存し、有効期限は発行から1時間。管理操作ごとにセッションと管理者の有効状態をD1で再確認する。パスワードはPBKDF2-SHA-256（600,000反復、16バイトのランダムsalt）で保存する。旧310,000反復のハッシュも検証では受け付け、ログイン成功時に600,000反復で再ハッシュして移行する（再ハッシュ失敗時は次回ログインで再試行）。平文パスワードとトークンをD1・ログ・Gitに残さない。ログイン試行はメールアドレス単位と接続元単位の両方で、15分間に5回までとし、期限切れの試行記録・セッションは日次Cronで削除する。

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
  admin_audit_logs {
    INTEGER id PK
    TEXT event_type
    TEXT resource
    TEXT resource_id
    INTEGER status
    INTEGER created_at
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

初期管理者は公開登録APIを使わず、運用者がローカルでパスワードハッシュを生成してD1に登録する（本番は確認入力付きの `pnpm admin:create:production`、パスワードは対話入力のみ）。`ADMIN_API_ENABLED`は開発・本番とも`true`で、管理APIと認証情報の日次整理が本番でも動く。緊急時は `false` へ戻して再デプロイすれば止められる。監査ログ（`admin_audit_logs`、migration `0024`）はイベント種別・リソース・ID・ステータスのみを保存し、メールアドレス・IP・本文・トークンは保存しない。記録はベストエフォートで、テーブル未適用でもログイン・更新は止まらない。保持期間は未定（単一管理者運用のため増加は緩やか）。トークン紛失時は再ログインし、不要なセッションはログアウトで失効させる。管理者無効化で既存セッションも直ちに拒否する。削除API・管理画面は含めない。ロールは本人のみ運用のため単一のまま。
