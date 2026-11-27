# Pei Portfolio

`12-Portfolio最新アイデア.md` に沿ったFE・BEの実装です。FE・BEを1つのGitリポジトリで管理し、Cloudflareへのデプロイ先は分けます。Cloudflareへ公開済みです。

- `portfolio-fe`: Void / React / Tailwind CSS 4 / Markdown / React Island
- `portfolio-be`: Hono / Valibot / Turnstile / Drizzle / D1

## 検証・起動

FE・BEの依存導入、型チェック、17件の単体テスト、FE静的ビルド、BEのdeploy --dry-run、ローカルD1マイグレーションを確認済み。主要5ページのHTTP 200、問い合わせAPIの201、ローカルD1への1件保存も確認済みです。ブラウザでの表示・操作確認は未実施。FEのCSSには9件のLint警告が残っています（エラーなし）。本番API・サイトを公開済みです。

このMacではプロジェクト専用のNode 24.22.3とpnpm 10.33.2を.toolsに導入済みです。既存のNode設定は変更していません。親ディレクトリから別ターミナルで起動します。

```sh
./pnpm-local --dir portfolio-be dev
```

```sh
./pnpm-local --dir portfolio-fe dev
```

FE: http://localhost:5173 / BE: http://localhost:8787

.toolsはGit対象外です。他のマシンではNode 24.22以上の24系とpnpm 10.33.2を準備し、各ディレクトリで `pnpm install --frozen-lockfile` を実行してください。

ローカル設定を作り直す場合:

```sh
cp portfolio-fe/env.local.sample portfolio-fe/.env
cp portfolio-be/.dev.vars.example portfolio-be/.dev.vars
./pnpm-local --dir portfolio-be exec cf d1 migrations apply 1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
```

環境ファイルには公式テストキーのみ設定しています。FEのVoid 1.12では.env.local/.env.productionを使わず、env.tsで宣言して.envをローカル用に使用します。ビルド時の公開値はシェル環境変数で渡してください。未設定のビルドではフォームを準備中表示にします。

各パッケージで `pnpm typecheck`、`pnpm test`、`pnpm check`、`pnpm build` を利用できます。FE出力はdist/clientと.cloudflare/output、BEのbuildは公開しないdry-runです。

## コンテンツ編集

- トップ・プロフィール: portfolio-fe/pages/index.island.tsx
- 作品: portfolio-fe/pages/projects/*.md
- 記事: portfolio-fe/pages/articles/*.md
- GitHubプロフィール: VITE_GITHUB_URL（未設定では非表示）

個人の実績・経歴・GitHubアカウントは未提供なので、今回のポートフォリオのみ作品として掲載。記事追加時はトップと記事一覧のリンクも更新してください。作品は固定ルートで生成しています。動的ルートを追加する場合はgetPrerenderPaths()で全URLを列挙します。

## 公開前の設定

1. CloudflareでD1とTurnstileウィジェットを作成する。
2. BEのD1_DATABASE_IDに実際のIDを設定し、本番マイグレーションを適用する。
3. BEに本番TURNSTILE_SECRET_KEYを登録する。
4. FEに本番VITE_API_BASE_URL、VITE_TURNSTILE_SITE_KEY、VITE_GITHUB_URLを設定する。
5. プロフィール・問い合わせのプライバシー文面を確認する。
6. BE、FEの順に公開し、作品の直リンクと実際の問い合わせ保存を確認する。

想定Worker名はメモの綴りどおりpei-portflolio / api-pei-portflolio。無料プランの無料枠内で運用する前提です。Turnstileはボット対策であり、厳密なレート制限は未導入です。必要に応じてCloudflare側で設定してください。

## Cloudflare本番環境（2026-11-27）

- FE: https://pei-portflolio.harrier2070.workers.dev
- BE: https://api-pei-portflolio.harrier2070.workers.dev
- D1: portfolio-contacts（初期マイグレーション適用済み）
- Turnstile: Pei Portfolio、Managed、本番FEホストのみ許可

FE再公開: 親ディレクトリで `./deploy-fe`。公開可能なビルド値はportfolio-fe/deploy.envにあります。
BE再公開: `./pnpm-local --dir portfolio-be exec cf deploy`。初回に本番Secretを登録済みです。
本番Secretのローカル控えはGit対象外のportfolio-be/.env.secrets.productionです。Gitやチャットへ貼らないでください。
GitHub Actionsは検証のみで、自動デプロイはまだ設定していません。
