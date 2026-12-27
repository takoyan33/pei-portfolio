# portfolio-fe

VoidとReactでページ枠を静的配信するフロントエンドです。制作実績・プロフィール・スキルはReact IslandからHonoの公開GET APIを取得し、技術記事はZennの同期データを表示します。[開発規約](CONTRIBUTING.md) / [全体構成](../docs/operations/cloudflare.md)

共通UIは[Storybook](../docs/development/storybook.md)で状態を確認できます。ルートから`./pnpm-local --dir portfolio-fe storybook`で起動します。

## 本番URL

- [ポートフォリオ](https://pei-portflolio.harrier2070.workers.dev)
- [問い合わせフォーム](https://pei-portflolio.harrier2070.workers.dev/contact/)
- 通信先: [BEヘルスチェック](https://api-pei-portflolio.harrier2070.workers.dev/api/health)

## アーキテクチャ

```mermaid
flowchart LR
  M[pages内のMarkdown] --> V[Void / Vite build]
  R[Reactページ・CSS] --> V
  V --> S[Cloudflare Static Assets]
  S --> B[ブラウザ]
  B -->|公開GET /api/v1| A[別オリジンのHono API]
  B --> F[フォームIsland]
  F <-->|トークン取得| T[Turnstile]
  F -->|JSON送信| A
```

ページ枠・記事は静的ファイルで配信し、制作実績・プロフィール・スキルはAPIの取得状態を表示します。フォームは入力エラー、送信中、成功、失敗を表示します。失敗時は入力を保持し、トークンを再取得します。[公開データの取得設計](../docs/frontend/設計書/api-v1-data.md)

## 使用ライブラリ

| ライブラリ                                     | 用途                           |
| ---------------------------------------------- | ------------------------------ |
| void、@void/react、React、React DOM            | 静的ページ・React Island       |
| @void/md                                       | Markdownの記事・作品ページ     |
| Vite、TypeScript                               | ビルド・型チェック             |
| Tailwind CSS、@tailwindcss/vite                | CSS生成                        |
| class-variance-authority、clsx、tailwind-merge | UIのバリエーション・クラス管理 |
| react-hook-form、@hookform/resolvers、Valibot  | フォームとスキーマ検証         |
| @marsidev/react-turnstile                      | Turnstileウィジェット          |
| Biome、Vitest                                  | Lint・整形・単体テスト         |

UI部品は `src/components/ui/` で管理しています。解決バージョンは [pnpm-lock.yaml](pnpm-lock.yaml) を参照してください。

## セットアップ手順

Node.js 24.22以上の24系とpnpm 10.33.2を用意します。以下は `portfolio-fe/` 内で実行してください。

```sh
pnpm install --frozen-lockfile
# 初回のみ。既存設定がある場合は上書きしない
cp env.local.sample .env
pnpm dev
```

[http://localhost:5173](http://localhost:5173) を開きます。問い合わせを試すには [BEのセットアップ](../portfolio-be/README.md#セットアップ手順) と起動も必要です。

このMacの専用環境では、リポジトリルートから `./pnpm-local --dir portfolio-fe dev` でも起動できます。

公開GET v1をローカルで見る場合は、先に [BEのローカルD1マイグレーションとサンプル投入](../portfolio-be/README.md#公開get-v1のローカル確認) を行い、BEを起動します。MSWモードは同じ `/api/v1` パスに架空データを返します。本番は2026-12-08に反映しました。[読取確認](../docs/operations/deployment-2026-12-08.md)を参照してください。

### 本番データ参照モード

ローカルFEから本番BE API（本番D1に接続）を参照する場合は、次のコマンドを使います。

```sh
./pnpm-local --dir portfolio-fe dev:production
```

`portfolio-fe/deploy.env` の `VITE_API_BASE_URL` を接続先として使用し、MSWは無効になります。制作実績・プロフィールなどのGETは本番データを表示できます。問い合わせフォームの送信も本番BEへ到達するため、送信確認には使用せず、通常は入力確認までにしてください。

### 環境変数

| 変数                    | ローカル設定・用途                          |
| ----------------------- | ------------------------------------------- |
| VITE_API_BASE_URL       | `http://localhost:8787`。末尾スラッシュなし |
| VITE_TURNSTILE_SITE_KEY | サンプルの公式テストSite Key                |
| VITE_GITHUB_URL         | GitHubプロフィールURL。未設定では非表示     |

変数の宣言は [env.ts](env.ts) にあります。ローカル値は `.env` を使います。導入済みVoidは `.env.local`・`.env.production` をサポートしません。

`VITE_*` は公開情報です。Secret Keyを入れないでください。本番ビルドは `.env` の公開値を使わないため、シェル環境変数で渡します。API URLやSite Keyがないビルドでは、フォームを準備中として表示します。

## 編集・検証

| ファイル                       | 内容                             |
| ------------------------------ | -------------------------------- |
| pages/index.island.tsx         | トップ・プロフィール             |
| src/components/SkillGrid.tsx   | 個別スキルの経験年数・開閉表示   |
| pages/projects/*.md            | 作品詳細                         |
| pages/articles/*.md            | 技術記事                         |
| src/components/ContactForm.tsx | 問い合わせフォーム               |
| src/lib/schema.ts              | BEと揃える入力制約               |
| src/style.css                  | 共通スタイル・レスポンシブ・配色 |

記事追加時はトップと一覧のリンクも更新します。

トップのSkillはカテゴリを常時表示し、HTMLやCSS(SCSS)などの個別カードをクリックして説明文を開閉します。経験年数は閉じたカードでも名前・評価の下に表示し、開いた説明文には重複表示しません。開閉状態は `aria-expanded` と `＋` / `−` で示し、キーボード操作にも対応しています。公開スキルは4分類27件で、更新手順は[コンテンツ開発手順](../docs/frontend/content-development.md#スキルの登録更新)を参照してください。

```sh
pnpm format
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

静的出力先は `dist/client/`。Cloudflare向けの成果物は `.cloudflare/output/` にも生成されます。buildだけでは公開しません。

## 本番への再公開

Cloudflareの認証・対象アカウントへの権限が必要です。以下は `portfolio-fe/` 内で実行します。

```sh
set -a
. ./deploy.env
set +a
pnpm exec void deploy --platform cloudflare
```

このMacではリポジトリルートの `./deploy-fe` が同じ公開値を読み込んで実行します。[deploy.env](deploy.env) にはAPI URL・Site Key・GitHub URLのみを保存しています。変更後は再ビルド・再公開が必要です。

GitHub Actionsはmainの検証成功後にBE・FEを公開します（Cloudflare APIトークンの登録が必要です）。独自のアカウントへ公開する場合は、`void.config.ts` のアカウント・Worker名と、BEの許可Origin、Turnstileの許可ホストも合わせて設定してください。

## ブログ・制作実績（追加実装）

ブログはZenn RSSを同期して一覧表示、制作実績はD1の公開データをGET APIから取得します。自由な本文はMarkdown／テキスト対応です。

[MSWの起動・Zenn同期・ローカルD1登録手順](../docs/frontend/content-development.md)を参照してください。公開GETの本番反映と確認結果は[本番反映記録](../docs/operations/deployment-2026-12-08.md)に記載しています。

## About・Contactの追加（2026-11-30）

プロフィールの経歴・職歴・資格GET APIと、問い合わせの入力→確認→完了を追加しました。MSWで実送信せずに確認できます。プロフィールには0003のマイグレーションが必要です。[設定・検証手順](../docs/frontend/content-development.md#aboutcontact2026-11-30追加)を参照してください。本番は未反映です。

## 問い合わせの再送（2026-12-02）

確認時にUUIDの `submissionId` を生成します。同じ内容の手動再送はIDを維持し、Turnstileのみ取り直します。入力・IDは画面内メモリで保持し、再読込すると消えます。POSTは自動再送しません。コードは本番反映済みですが、今回の確認では本番送信を行っていません。[反映記録](../docs/operations/deployment-2026-12-08.md)
