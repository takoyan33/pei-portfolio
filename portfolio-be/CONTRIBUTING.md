# BE開発規約

この規約は `portfolio-be/` の今後の開発・レビューに適用します。API契約は [README](README.md)、公開・運用の構成は [Cloudflare構成](../docs/operations/cloudflare.md) を参照してください。

## 設計方針

- Hono Workerは問い合わせの検証・保存を担当する。作品・記事の閲覧をAPIに依存させない。
- ブラウザの入力検証を信頼せず、BEで必ず検証する。
- 保存が完了した後に成功を返す。依存サービスの失敗を成功として扱わない。
- FE・BEのAPI契約変更は同じリポジトリ内で揃える。別々に公開されるため、公開順と互換性も確認する。

## 配置と命名

| 対象                       | 配置・命名                 | 例                         |
| -------------------------- | -------------------------- | -------------------------- |
| エントリーポイント・ルート | `src/index.ts`             | `GET /api/health`          |
| 入力スキーマ               | `src/schema.ts`            | `contactSchema`            |
| DBスキーマ                 | `src/db.ts`                | `contacts`                 |
| SQLマイグレーション        | `migrations/連番_内容.sql` | `0001_create_contacts.sql` |
| テスト                     | `tests/*.test.ts`          | `contact.test.ts`          |
| Worker設定                 | `cloudflare.config.ts`     | D1・Origin・Secret         |

TypeScriptの型はPascalCase、関数・変数はcamelCase、環境変数・バインディング名はUPPER_SNAKE_CASEを使用します。SQLのテーブル・カラムはsnake_caseに揃えます。機能が増えたらルートや処理を責務ごとに分割し、巨大なエントリーポイントに集約しません。

## TypeScript・実行環境

- strict設定を維持する。型エラーを隠すための `any` や `@ts-ignore` を追加しない。
- 外部JSONは型アサーションだけで信頼せず、必要なフィールドを検証する。
- フォーマット・import順はBiomeに任せる。
- Cloudflare Workersで実行できるAPIを使う。永続保存をプロセスのメモリやローカルファイルに依存させない。
- 外部通信にはタイムアウトを設ける。失敗時に内部スタックやSecretをレスポンスへ含めない。

## APIの規約

- パスは `/api/` 配下、入出力はJSONを基本とする。
- リクエストのサイズ、Content-Type、JSON形式、項目の制約を確認する。
- 入力制約はValibotで定義し、FEの `src/lib/schema.ts` と揃える。
- 成功・失敗のステータスとレスポンス構造は既存契約を維持する。破壊的変更は利用側と公開順を整理してから行う。
- 失敗は `{ "error": "表示用メッセージ" }` を基本とする。エラー内容を利用者が修正できる範囲で伝える。
- ヘルスチェックの意味を変える場合はドキュメントを更新する。現状はWorkerの応答確認であり、D1疎通確認ではない。

## CORS・Turnstile・個人情報

- 許可Originは `FE_ORIGIN` に限定する。問い合わせAPIに無条件の `*` やCookie送信を導入しない。
- CORSとOrigin検査を認証・ボット対策の代替にしない。
- Turnstileは必ずサーバーのSiteverifyで検証し、本番では成功・hostname・actionを確認する。
- ローカルテストキーの例外を本番へ広げない。テスト用の検証バイパスを公開コードに追加しない。
- 名前・メール・本文・トークン・Secretをログへ出力しない。テストには架空のデータを使用する。
- 受信一覧や管理APIを追加する場合は、そのAPIにも認証・権限確認を実装する。
- Turnstileとレート制限は別の機能。現状、厳密なレート制限は未導入であることを維持・明記する。

## D1・マイグレーション

- Drizzleの定義とSQLマイグレーションを一致させる。
- 本番適用済みのSQLを改変せず、変更は新しい連番ファイルとして追加する。
- SQLにユーザー入力を文字列連結しない。Drizzleやバインドパラメーターを使う。
- トークンなど保存不要な情報はDBに残さない。
- カラム削除・必須化などは既存データと旧Workerへの影響を確認し、復旧方法を用意する。
- 先にローカルD1で適用・動作確認し、本番への適用は対象IDとSQLを確認して行う。

`--local` がないマイグレーションコマンドは本番に作用します。DB IDの選択は `cloudflare.config.ts` を参照してください。現在はdevelopmentモードでローカルID、それ以外で本番IDを使い、`D1_DATABASE_ID` の指定があれば優先します。

## Secret・依存関係

- Node.js 24.22以上の24系、pnpm 10.33.2を使用する。
- 依存追加・更新時は `package.json` と `pnpm-lock.yaml` を一緒に管理する。CIでは `pnpm install --frozen-lockfile` を使う。
- ローカルSecretは `.dev.vars`、本番SecretはCloudflare Secretで管理する。
- `.env.secrets.production` はGit対象外の控え。実値をソース・ログ・PR本文へ載せない。
- `.dev.vars.example` に置けるのは公式テスト値など公開可能な値だけ。
- `.cloudflare/`、`.wrangler/`、ローカルDB、ビルド成果物をコミットしない。

## テスト・変更時の確認

次のコマンドは `portfolio-be/` 内で実行します。このMacの専用環境を使う場合は、ルートで `./pnpm-local --dir portfolio-be <コマンド>` に読み替えます。

```sh
pnpm format
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

`pnpm build` は `cf deploy --dry-run` で、公開は行いません。

テストケース名（`describe` / `it` / `test` の説明文）は日本語で記載します。API・保存処理の変更時は、影響する成功経路と失敗経路をテストします。入力不備、Origin不一致、不正JSON、Turnstile失敗・ホスト/action不一致、DB失敗などが対象です。モックを使った単体テストと、ローカルD1による保存確認は区別してください。

コミットメッセージは日本語で記載し、変更内容を簡潔に表します。

JavaScript・TypeScriptの警告とエラーは、既存分も含めてすべて解消してからPRを提出します。警告の非表示やルール無効化だけで解消扱いにしません。

画面やメールなど表示色を扱う場合は、複数箇所で使う色を定数・設定値から参照します。1箇所だけの装飾や外部仕様に合わせる必要がある色は、理由が明確な場合に限り直書きできます。

DB変更時はローカルマイグレーション後に保存結果を確認します。本番の実トークンを使う送信確認は、単体テストとは別の確認項目です。

## 公開・レビュー

再公開は `pnpm exec cf deploy`。本番マイグレーションやSecret更新が必要な場合は [Cloudflare構成](../docs/operations/cloudflare.md) の手順を使用します。既存D1を使う通常の再公開では、DBを新規作成しません。

コミットは `feat:`、`fix:`、`docs:`、`chore:` などに揃え、レビューには次を記載します。

- API・データ構造の変更点とFEへの影響。
- 実施した検証と未確認の項目。
- マイグレーション・Secret変更の有無。
- 互換性に影響する場合の公開順と復旧方針。
