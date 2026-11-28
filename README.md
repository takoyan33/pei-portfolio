# Pei Portfolio

作品・技術記事を静的配信し、問い合わせをAPIで受け付けるポートフォリオです。FE・BEを1つのリポジトリで管理し、Cloudflare Workersへ個別にデプロイします。

## 本番URL

| 対象 | URL |
| --- | --- |
| ポートフォリオ | [pei-portflolio.harrier2070.workers.dev](https://pei-portflolio.harrier2070.workers.dev) |
| お問い合わせ | [お問い合わせフォーム](https://pei-portflolio.harrier2070.workers.dev/contact/) |
| APIヘルスチェック | [api-pei-portflolio.harrier2070.workers.dev/api/health](https://api-pei-portflolio.harrier2070.workers.dev/api/health) |

Worker名の `portflolio` は現在の公開設定の綴りです。

## アーキテクチャ

```mermaid
flowchart LR
  subgraph Repo[GitHub: pei-portfolio]
    FS[portfolio-fe<br/>React・Markdown]
    BS[portfolio-be<br/>Hono]
  end
  FS -->|Voidで静的生成| F[FE Worker<br/>Static Assets]
  BS -->|cf deploy| A[BE Worker<br/>問い合わせAPI]
  B[ブラウザ] -->|HTML・CSS・JS| F
  B -->|POST /api/contact| A
  B <-->|トークン取得| T[Turnstile]
  A -->|トークン検証| T
  A -->|Drizzleで保存| D[(D1: portfolio-contacts)]
```

作品・記事の閲覧にAPI接続は不要です。問い合わせフォームだけがBEへ通信し、BEは入力とTurnstileを検証してD1に保存します。現在のBEは公開APIです。Service Bindingによる非公開化やQueuesは、今後の設計案であり未導入です。

## 使用ライブラリ・ツール

| 領域 | 技術 | 用途 |
| --- | --- | --- |
| FE | Void、React、TypeScript、Vite | 静的生成・React Island |
| スタイル | Tailwind CSS、class-variance-authority、clsx、tailwind-merge | スタイル・UI部品 |
| 記事 | @void/md | Markdownページ |
| フォーム | React Hook Form、@hookform/resolvers、Valibot | 入力管理・検証 |
| ボット対策 | @marsidev/react-turnstile、Cloudflare Turnstile | トークン取得・サーバー検証 |
| BE | Hono、@hono/standard-validator、Valibot | API・入力検証 |
| 保存 | Drizzle ORM、Cloudflare D1 | 問い合わせ保存 |
| 共通 | pnpm、Biome、Vitest、GitHub Actions | 依存管理・Lint・テスト・CI |
| 公開 | Void CLI、cf CLI、@cloudflare/vite-plugin | ビルド・ローカル実行・デプロイ |

依存関係と実際の解決バージョンは、各パッケージの `package.json` と `pnpm-lock.yaml` を参照してください。

## セットアップ

### 前提

- Node.js **24.22以上の24系**（`>=24.22.0 <25`）
- pnpm **10.33.2**
- ローカル開発ではCloudflare本番アカウント・本番Secretは不要。Turnstileの検証にはネット接続が必要です。

```sh
git clone https://github.com/takoyan33/pei-portfolio.git
cd pei-portfolio
pnpm --dir portfolio-fe install --frozen-lockfile
pnpm --dir portfolio-be install --frozen-lockfile
```

### 開発用設定とDB

初回だけ実行します。既存の環境ファイルがある場合は上書きせず内容を確認してください。

```sh
cp portfolio-fe/env.local.sample portfolio-fe/.env
cp portfolio-be/.dev.vars.example portfolio-be/.dev.vars
pnpm --dir portfolio-be exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
```

サンプルにはCloudflare公式テストキーが入っています。FEのVoid 1.12では `.env` を使用し、`.env.local`・`.env.production` は使用しません。

### 起動

別々のターミナルで実行します。

```sh
# ターミナル1
pnpm --dir portfolio-be dev
```

```sh
# ターミナル2
pnpm --dir portfolio-fe dev
```

- FE: [http://localhost:5173](http://localhost:5173)
- BE: [http://localhost:8787/api/health](http://localhost:8787/api/health)

CORSの設定に合わせ、ブラウザは `localhost` で開いてください。

このMacでは専用ツールを `.tools/` に導入済みです。ルートの `./pnpm-local --dir portfolio-fe dev` などでも起動できます。`.tools/` はGit対象外なので、clone先では通常のNode・pnpmを使用してください。

## 検証と公開

各パッケージ内で実行します。

```sh
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

FEのbuildは静的生成、BEのbuildは公開しないdry-runです。GitHub Actionsも検証のみで、自動デプロイは未設定です。本番公開方法は [FE README](portfolio-fe/README.md#本番への再公開)・[BE README](portfolio-be/README.md#本番への再公開) を参照してください。

セットアップ時には型チェック・17件の単体テスト・ビルド・ローカルD1保存を確認しました。本番ではページのHTTP応答、ヘルスチェック、不正トークンの拒否を確認済みです。実ブラウザから本番Turnstileを通した送信確認は未実施です。FEのCSSには既知のLint警告があります。

## ディレクトリ・ドキュメント

```text
pei-portfolio/
├── portfolio-fe/       # 画面・記事・フォーム
├── portfolio-be/       # API・DBスキーマ・マイグレーション
├── docs/               # 構成・設計・実装計画
└── .github/workflows/  # FE・BEのCI
```

- [FE README](portfolio-fe/README.md) / [FE開発規約](portfolio-fe/CONTRIBUTING.md)
- [BE README](portfolio-be/README.md) / [BE開発規約](portfolio-be/CONTRIBUTING.md)
- [現在のCloudflare構成](docs/cloudflare.md)
- [ネットワーク分離・耐障害性と実装計画（未実装）](docs/cloudflare-network-resilience-plan.md)
