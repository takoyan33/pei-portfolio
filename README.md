# Pei Portfolio

制作実績・技術記事・プロフィールを紹介するポートフォリオです。画面の使いやすさに加え、API設計、データ保存、障害時の動作、運用までを整理し、フロントエンドとバックエンドを再構築しました。

**[公開サイトを見る](https://pei-portflolio.harrier2070.workers.dev/) · [デザインコンセプト](docs/design/design-concept.md) · [技術選定理由](docs/architecture/technology-decisions.md) · [開発フロー](docs/development/development-flow.md) · [アーキテクチャ](#アーキテクチャ) · [設計書・画面仕様書](#設計書画面仕様書) · [ローカルで動かす](#ローカルで動かす)**

## このプロジェクトについて

**過去に制作した以下2つのポートフォリオを参考に、画面構成と機能を見直して再構築しました。**

- [nextjs-portfolio](https://github.com/takoyan33/nextjs-portfolio)：過去のポートフォリオ。画面構成・機能を検討する際の参考としています。
- [pei-portfolio](https://github.com/takoyan33/pei-portfolio)：本リポジトリの従来版。既存の制作物紹介や問い合わせ機能を土台に、設計・実装を更新しています。

今回の構成は **Void + React / Hono + Cloudflare D1** です。FE・BEを1つのリポジトリで管理し、Cloudflare Workersへ個別に公開します。画面仕様・実装設計・開発規約もコードと一緒に管理しています。

### 設計・実装のポイント

設計で重視した点と、関連する実装・資料をまとめています。

| 観点 | 設計・実装のポイント | 関連資料・コード |
| --- | --- | --- |
| 画面とデータの役割分担 | ページ枠・記事一覧は静的生成し、制作実績・プロフィールはAPIから取得 | [ブログ設計](docs/frontend/設計書/blog.md) / [制作実績設計](docs/frontend/設計書/portfolio.md) |
| ユーザー操作への配慮 | 問い合わせは入力→確認→完了の3段階。送信失敗時は画面内に入力を保持 | [問い合わせ仕様](docs/frontend/画面仕様書/contact.md) / [ContactForm](portfolio-fe/src/components/ContactForm.tsx) |
| API・データ整合性 | FE・BE双方で入力を検証。同じ受付IDの再送で二重保存を防止 | [公開API](portfolio-be/src/index.ts) / [内部Worker](portfolio-be/src/internal.ts) |
| 公開範囲と権限 | 公開GatewayからDB権限を分離し、管理操作はD1のセッションで認証 | [ネットワーク設計・耐障害性](docs/operations/cloudflare-network-resilience-plan.md) / [管理認証・ER図](docs/backend/auth-admin-erd.md) |
| テスト・保守性 | MSWによる異常系の表示確認、Vitest、FE・BEそれぞれのCIとPRの脆弱性検知 | [開発手順](docs/frontend/content-development.md) / [CI設定](.github/workflows/ci.yml) / [脆弱性検知CI](docs/development/security-ci.md) |
| 開発ハーネス | 要件カード、仕様書、評価チェック、PRテンプレートで変更を追跡 | [ハーネス開発フロー](docs/development/development-flow.md) / [.codex](.codex/README.md) |
| 運用への配慮 | 個人情報をアプリログへ出さず、受付停止・移行・復旧手順を文書化 | [運用・復旧手順](docs/operations/cloudflare-network-resilience-plan.md#4-ログと運用) |

## 主な機能

| 画面 | 機能 |
| --- | --- |
| トップ | サイトの紹介、制作実績・技術記事への導線 |
| 制作実績 | APIによる一覧・並び替え・詳細表示。本文はMarkdown／テキストの自由形式 |
| ブログ | Zenn RSSから同期した記事一覧・ページ切り替え。記事本文はZennへ遷移 |
| About | 紹介文、経歴・職歴・資格の表示 |
| Contact | 入力確認、Turnstile認証、D1保存、同じ内容の再送時の重複保存防止 |

2026-12-08にFE・BEとD1の公開GET構成を本番反映しました。[反映と読取確認の記録](docs/operations/deployment-2026-12-08.md)を参照してください。公開スキルは4分類（Frontend 8・Backend 6・Infra 4・Other 9）で27件です。2026-12-27にNeon側（nextjs-portfolio、2026-12-25更新）の現行値を正として合わせ直し、migration `0021_sync_skills_from_neon.sql` の本番D1適用で反映します。スキルカードでは経験年数を閉じた状態でも名前・評価の下に表示し、開閉で説明文を表示します。管理APIは本番でも有効です（`ADMIN_API_ENABLED=true`。利用には本番D1へのmigration `0024` 適用と管理者登録が必要）。各画面はMSWでも確認できます。スキルの更新手順は[コンテンツ開発手順](docs/frontend/content-development.md#スキルの登録更新)を参照してください。

## アーキテクチャ

以下は本番に反映した構成です。管理APIも本番で有効です（緊急時は `ADMIN_API_ENABLED=false` へ戻して再デプロイで停止）。

![システムアーキテクチャ](portfolio-fe/public/images/portfolio/pei-architecture.svg)

静的なページ枠とZenn記事一覧は、閲覧時のAPI通信に依存しません。制作実績・プロフィールはAPIから公開データを取得します。問い合わせはGatewayでOrigin・入力・Turnstileを確認し、内部Workerで保存が完了してから成功を返します。

内部Workerは公開URLを無効にし、GatewayにはDB Bindingを持たせません。これはBindingによる権限分離であり、プライベートサブネットを作る構成ではありません。無料枠で運用できる範囲を優先し、Queuesや別基盤へのフェイルオーバーは導入していません。

[Cloudflare構成の詳細](docs/operations/cloudflare.md) / [ネットワーク・耐障害性の設計と移行計画](docs/operations/cloudflare-network-resilience-plan.md)

## 使用技術

採用理由・代替案・制約・見直し条件は [技術選定理由](docs/architecture/technology-decisions.md) にまとめています。

| 領域 | 主な技術 | 用途 |
| --- | --- | --- |
| フロントエンド | Void、React、TypeScript、Vite | 静的生成・React Island |
| UI | Tailwind CSS、class-variance-authority、clsx、tailwind-merge | スタイル・共通部品 |
| コンテンツ | @void/md、react-markdown、fast-xml-parser | Markdown表示・Zenn RSS解析 |
| フォーム | React Hook Form、Valibot | 入力管理・検証 |
| バックエンド | Hono、@hono/standard-validator | API・リクエスト検証 |
| データ | Cloudflare D1、Drizzle ORM | 永続保存・公開データ読取・スキーマ定義 |
| インフラ | Cloudflare Workers、Service Binding、Turnstile | 配信・Worker間通信・ボット対策 |
| 開発・品質 | pnpm、MSW、Vitest、Biome、GitHub Actions | 依存管理・モック・テスト・Lint・CI |

依存関係は [FE package.json](portfolio-fe/package.json) / [BE package.json](portfolio-be/package.json)、解決バージョンは各パッケージのlockfileを参照してください。

## 設計書・画面仕様書

### 構成・運用

| 資料 | 内容 |
| --- | --- |
| [技術選定理由](docs/architecture/technology-decisions.md) | 要件に対する採用理由、代替案、受け入れた制約と見直し条件 |
| [デザインコンセプト](docs/design/design-concept.md) | 色、タイポグラフィ、余白、ページ別の体験、レスポンシブ、アクセシビリティ |
| [デザインハーネス](docs/design/design-harness.md) | UI変更時の評価基準と確認手順 |
| [Cloudflare構成](docs/operations/cloudflare.md) | FE・BEの役割、配信・API・DBの接続 |
| [FEディレクトリ構造](docs/frontend/directory-structure.md) | portfolio-fe の構成、ビルド時焼き込み・Zenn同期・MSWの流れ、変更箇所の目安 |
| [BEディレクトリ構造](docs/backend/directory-structure.md) | portfolio-be の構成、Gateway→内部Worker→D1の流れ、変更箇所の目安 |
| [デプロイ手順](docs/operations/deploy.md) | 通常デプロイ、migration適用、デプロイ後の確認、失敗時の対応 |
| [ネットワーク設計・耐障害性と実装計画](docs/operations/cloudflare-network-resilience-plan.md) | アーキテクチャ図、権限分離、再送対策、移行・復旧手順 |
| [ログ設計](docs/operations/cloudflare-logging.md) | ログの用途・収集方針・導入計画。今回の実装範囲はネットワーク設計書を参照 |

### 画面

| 画面 | 仕様書 | 設計書 |
| --- | --- | --- |
| トップ | [画面仕様](docs/frontend/画面仕様書/home.md) | [実装設計](docs/frontend/設計書/home.md) |
| ブログ | [画面仕様](docs/frontend/画面仕様書/blog.md) | [実装設計](docs/frontend/設計書/blog.md) |
| 制作実績 | [一覧仕様](docs/frontend/画面仕様書/portfolio.md) / [詳細仕様](docs/frontend/画面仕様書/portfolio-article.md) | [実装設計](docs/frontend/設計書/portfolio.md) |
| About | [プロフィール仕様・設計](docs/frontend/画面仕様書/about.md) | 同左 |
| Contact | [問い合わせ仕様・設計](docs/frontend/画面仕様書/contact.md) | 同左 |
| プライバシーポリシー | [画面仕様](docs/frontend/画面仕様書/privacy-policy.md) | 静的ページ |

初期の画面仕様書には過去の技術構成を前提とした記述が含まれます。再構築後の方針は各実装設計書を、API・再送対策の最新構成はネットワーク設計書を参照してください。

### 開発ガイド

- [FE README](portfolio-fe/README.md) / [FE開発規約](portfolio-fe/CONTRIBUTING.md)
- [BE README](portfolio-be/README.md) / [BE開発規約](portfolio-be/CONTRIBUTING.md)
- [コンテンツ登録・Zenn同期・MSWの開発手順](docs/frontend/content-development.md)

## ローカルで動かす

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

画面だけを確認する場合は、FEの起動コマンドを `pnpm --dir portfolio-fe dev:mock` に変更するとMSWのサンプルデータを利用できます。BE・DBの起動は不要です。サンプルには架空データであることを表示し、問い合わせは実送信しません。詳細は [コンテンツ・MSW開発手順](docs/frontend/content-development.md) を参照してください。

## 品質確認・公開状況

FE・BEそれぞれで以下を実行します。[GitHub ActionsのCI](.github/workflows/ci.yml) はPR作成・更新、mainへのpush、手動実行で起動し、FE・BEを並列に検証します。Lint・整形、型チェック、テスト、ビルドを個別のステップで表示し、依存関係のインストール成功後は途中のチェックが失敗しても残りを実行します。失敗はジョブ結果に反映されます。

```sh
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

2026-12-02の検証では、FE 37件・BE 29件のテスト、型チェック、ビルドが成功しています。同じ受付IDでの再送、異なる内容の拒否、既存DB行の保持、DB障害をテストしています。ローカル環境ではGateway→内部Worker→D1のGET疎通と、公開入口から内部パスが404になることを確認しました。FEのCSSには既存のLint警告が残っています。

FEのbuildは静的生成、BEのbuildは両Workerのdry-runとネットワーク設定検査です。mainへのpush後はCI成功を条件にCloudflareへ自動デプロイします。認証・管理APIは本番でも有効です（ログイン・ログアウト・監査ログ付き）。本番D1へのmigration `0024`（監査ログ）適用と管理者登録（`pnpm admin:create:production`）は運用者が手元で実施します。[管理認証・ER図](docs/backend/auth-admin-erd.md) / [FE README](portfolio-fe/README.md#本番への再公開) / [BE README](portfolio-be/README.md#本番への再公開)

## ディレクトリ構成

```text
pei-portfolio/
├── portfolio-fe/       # 画面・記事・フォーム・MSW
├── portfolio-be/       # 公開API・内部Worker・DB・マイグレーション
├── docs/               # 画面仕様・設計・運用手順
└── .github/workflows/  # FE・BEのCI
```
