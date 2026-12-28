# フロントエンド（portfolio-fe）のディレクトリ構造

`portfolio-fe/` は Void + React + TypeScript で作る静的サイトです。ページの枠と主要な公開データはビルド時に静的コンテンツへ焼き込み、操作が必要な部分だけを React Island として動かします。バックエンド側の構造は [バックエンドのディレクトリ構造](../backend/directory-structure.md) を参照してください。

この文書のツリーは主要なものだけを示します。`node_modules/`、`dist/`、`.void/`、`.cloudflare/` などの生成物・依存関係は省略しています（いずれも手で編集する場所ではありません）。

## ディレクトリツリー

```text
portfolio-fe/
├── pages/                        # ルーティング単位のページ（Voidのファイルベースルーティング）
│   ├── layout.island.tsx         # 全ページ共通レイアウト（ヘッダー・フッター・全体CSSの読み込み）
│   ├── index.island.tsx          # トップ（/）
│   ├── about.island.tsx          # プロフィール（/about/）
│   ├── about.server.ts           # Aboutの <head>（タイトル）定義
│   ├── contact.island.tsx        # お問い合わせ（/contact/）
│   ├── contact.server.ts         # Contactの <head> 定義
│   ├── privacy-policy.island.tsx # プライバシーポリシー（/privacy-policy/）
│   ├── 404.island.tsx            # 404ページ
│   ├── blog/
│   │   └── index.island.tsx      # 記事一覧（/blog/）。Zenn同期データを表示
│   ├── portfolio/
│   │   ├── index.island.tsx      # 制作実績一覧（/portfolio/）
│   │   ├── 1/ 〜 9/              # 制作実績の個別ページ（/portfolio/1/ 〜 /portfolio/9/）
│   │   │   ├── index.island.tsx  #   WorkPage に id を渡すだけの薄いページ
│   │   │   └── index.server.ts   #   work-seo.json から OGP 等の <head> を生成
│   │   ├── works/
│   │   │   ├── layout.island.tsx # works 配下共通（画像ビューア）
│   │   │   └── 1/ 〜 9/          # /portfolio/works/1/ 〜 /portfolio/works/9/（上記と同内容の重複ページ）
│   │   └── detail/
│   │       └── index.island.tsx  # /portfolio/detail/?id=... 閲覧時にAPIから本文を取得する詳細
│   ├── articles/                 # サイト内の技術記事（Markdown）
│   │   ├── index.island.tsx      #   記事一覧（/articles/）
│   │   ├── layout.island.tsx
│   │   ├── static-and-api.md
│   │   └── contact-security.md
│   └── projects/
│       ├── layout.island.tsx
│       └── portfolio.md          # プロジェクト紹介のMarkdownページ
├── src/
│   ├── components/               # 画面部品（下表参照）
│   │   └── ui/                   # button / input などの共通UI部品（Storybook対象）
│   ├── lib/                      # API取得・検証スキーマ・表示用ロジック（下表参照）
│   ├── data/                     # ビルド時に使うスナップショットJSON（下表参照）
│   ├── mocks/                    # MSWのハンドラーとブラウザ起動
│   ├── styles/
│   │   └── _colors.scss          # 色の定義
│   ├── style.css                 # 全体スタイル
│   ├── collections.css           # 一覧系ページのスタイル
│   ├── home-preview.css          # トップまわりのスタイル
│   ├── profile-contact.css       # プロフィール・問い合わせのスタイル
│   ├── virtual-public-content.d.ts  # virtual:public-content の型宣言
│   └── virtual-work-content.d.ts    # virtual:work-content の型宣言
├── public/                       # そのまま配信される静的ファイル
│   ├── favicon.svg
│   ├── mockServiceWorker.js      # MSW生成物（手編集しない）
│   └── images/
│       ├── myphoto.png / logo-only.svg / github-logo.png / qiita-logo.png
│       ├── og/                   # 制作実績ごとのOG画像（work-1.png 〜 work-9.png）
│       ├── portfolio/            # 制作実績の画像・アーキテクチャ図（pei-architecture.svg 等）
│       └── skill/                # スキルアイコン（front/ back/ infra/ other/ に分類）
├── scripts/
│   ├── work-content-plugin.ts    # ビルド時に公開APIを取得して焼き込むViteプラグイン
│   ├── sync-zenn.mjs             # Zenn RSSを src/data/zenn.json へ同期
│   ├── zenn-feed.mjs             # RSSの解析・検証（sync-zenn から利用）
│   └── dev-production.sh         # ローカルFEを本番BEへ向ける dev:production の実体
├── tests/                        # Vitestのテスト
├── .storybook/                   # Storybook設定（main.ts / preview.ts / vite.config.ts）
├── void.config.ts                # Void設定（static出力、タイトル・metaの既定値、公開先）
├── vite.config.ts                # Viteプラグイン構成（work-content-plugin をここで登録）
├── vitest.config.ts              # テスト対象の指定
├── env.ts                        # 環境変数の定義（VITE_API_BASE_URL 等）
├── env.local.sample              # ローカル用 .env のサンプル
├── deploy.env                    # dev:production が読み込む接続先設定
├── biome.json / tsconfig.json    # Lint・整形 / 型チェック設定
├── package.json / pnpm-lock.yaml / pnpm-workspace.yaml
├── README.md                     # FEの起動・公開手順
└── CONTRIBUTING.md               # FE開発規約
```

### 制作実績ページの重複について

`pages/portfolio/1/` 〜 `9/` と `pages/portfolio/works/1/` 〜 `9/` は、どちらも同じ制作実績（id `1`〜`9`）を表示する重複ページです。各ページ自体は `src/components/WorkPage.tsx` に id を渡すだけの薄いファイルで、本文は共通です。違いは次の2点だけです。

- `portfolio/<id>/` 側はページ内で `WorkImageViewer` を読み込み、`works/<id>/` 側は `works/layout.island.tsx` でまとめて読み込む
- SEO用の canonical URL は `src/lib/work-seo.ts` が `/portfolio/<id>/` を正としている

実績を追加・変更するときに両方のページを直す必要はなく、データ側（後述の公開API／スナップショット）を更新します。新しい id の静的ページを増やす場合のみ、両系統にディレクトリを追加し、`src/data/work-seo.json` と `public/images/og/` のOG画像も揃えてください。静的ページがない id は `/portfolio/detail/?id=...` で表示されます（`workUrl()` が振り分けます）。

## 各ディレクトリ・主要ファイルの役割

### pages/

Void のファイルベースルーティングです。`*.island.tsx` がページ本体、`*.server.ts` が `<head>`（タイトル・OGP）の定義、`layout.island.tsx` が配下共通の枠です。Markdown ファイル（`articles/*.md`、`projects/portfolio.md`）は `@void/md` でページ化されます。

| ファイル | 役割 |
| --- | --- |
| `layout.island.tsx` | ヘッダー（`SiteNavigation`）・フッター・全体CSSの読み込み |
| `index.island.tsx` | トップ。`virtual:public-content`（プロフィール・制作実績・スキル）と `src/data/zenn.json`（記事）を表示 |
| `about.island.tsx` | プロフィール。`virtual:public-content` の profiles / histories / jobs / licenses を表示 |
| `blog/index.island.tsx` | Zenn記事一覧。`src/data/zenn.json` を `BlogBrowser` へ渡す |
| `portfolio/index.island.tsx` | 制作実績一覧。`virtual:public-content` の portfolios を表示 |
| `portfolio/1〜9/`、`portfolio/works/1〜9/` | 制作実績の静的詳細。本文は `virtual:work-content` から取得 |
| `portfolio/detail/index.island.tsx` | 閲覧時に公開APIから本文を取得する詳細（静的ページのない id 用） |
| `contact.island.tsx` | お問い合わせ。`ContactForm` を配置するだけ |
| `privacy-policy.island.tsx` / `404.island.tsx` | 静的な固定ページ |

### src/components/

| ファイル | 役割 |
| --- | --- |
| `SiteNavigation.tsx` | ヘッダーのナビゲーション |
| `ProfileIntro.tsx` | プロフィール紹介文（トップ／About 共通） |
| `AboutProfile.tsx` | 経歴・職歴・資格のタイムライン表示 |
| `SkillGrid.tsx` | スキルカード（分類・評価・経験年数・説明の開閉、アイコンは `/images/skill/` 配下） |
| `PortfolioBrowser.tsx` | 制作実績一覧（トップのスライダー表示と一覧ページで共用） |
| `WorkPage.tsx` | 静的詳細ページの本体。`virtual:work-content` から id の本文を取り出す |
| `WorkArticle.tsx` | 制作実績本文の描画（Markdown／テキスト、画像の拡大表示） |
| `WorkImageViewer.tsx` | 本文画像のダイアログ表示 |
| `PortfolioArticle.tsx` | `/portfolio/detail/` 用。閲覧時にAPIから詳細を取得して描画 |
| `BlogBrowser.tsx` | Zenn記事一覧（ページ切り替え。MSW時はモック記事を取得） |
| `ContactForm.tsx` | 問い合わせフォーム（入力→確認→完了、Turnstile、再送時の受付ID保持） |
| `ContentState.tsx` | MSWプレビュー表示・読み込みエラー表示の共通部品 |
| `ui/button.tsx` / `ui/input.tsx` | 共通UI部品。`ui/button.stories.tsx` が Storybook のストーリー |

### src/lib/

| ファイル | 役割 |
| --- | --- |
| `content-api.ts` | MSW有効判定（`mockEnabled`）・MSW起動（`prepareMocks`）・API取得（`getJson`、制作実績の一覧／詳細） |
| `contact-api.ts` | 問い合わせ送信（通常は `POST /api/contact`、MSW時は `/__mock/contact`） |
| `contact-attempt.ts` | 同じ入力の再送で受付ID（submissionId）を再利用する判定 |
| `schema.ts` | 問い合わせ入力の Valibot スキーマ（BE側と同等の制約） |
| `content.ts` | 制作実績の一覧／詳細の Valibot スキーマ（ビルド時プラグインの検証にも使う） |
| `profile.ts` | 経歴・職歴・資格のスキーマと型 |
| `public-profile.ts` | 公開プロフィールの取得（閲覧時取得用。短時間の sessionStorage キャッシュ付き） |
| `skills.ts` | スキルの型・スキーマと取得関数（分類リソースの定義を含む） |
| `public-content-types.ts` | `virtual:public-content` 全体の型（`PublicContent`） |
| `site.ts` | サイト名・外部リンク（GitHub / Qiita / Zenn） |
| `work-seo.ts` | 制作実績の `<head>` 生成と、静的ページ／detail への振り分け（`workUrl`） |

### src/data/（スナップショット）

| ファイル | 役割 |
| --- | --- |
| `public-content.json` | 公開API（profiles / skills / histories / jobs / licenses / portfolios）のフォールバックスナップショット。ビルド時にAPIを取得できない場合と、開発サーバー起動時に使われる |
| `work-content.json` | 制作実績 id `1`〜`9` の本文スナップショット（`virtual:work-content` のフォールバック） |
| `work-seo.json` | id `1`〜`9` のタイトル・説明文（OGP生成用。APIではなくこのファイルが正） |
| `zenn.json` | Zenn記事一覧の同期結果（`username` / `syncedAt` / `items`）。`sync:zenn` が書き換える |

### その他

| 場所 | 役割 |
| --- | --- |
| `src/mocks/handlers.ts` | MSWハンドラー本体（制作実績・Zennモック）とサンプルデータ。テストでも `msw/node` 経由で共用 |
| `src/mocks/profile-contact.ts` | スキル・プロフィール・問い合わせのMSWハンドラー（`?mock=error` 等のシナリオ切替） |
| `src/mocks/browser.ts` | ブラウザ用MSWワーカーの生成 |
| `public/images/skill/{front,back,infra,other}/` | スキルアイコンSVG。DBの `icon` 値はカテゴリからの相対パス（例: `front/voidzero.svg`） |
| `tests/` | Vitestテスト（フォーム遷移、記事一覧、スキル表示、公開データ取得、Zenn RSS解析など） |
| `void.config.ts` | `output: "static"`、タイトルテンプレート、既定meta、Cloudflare公開先 |
| `vite.config.ts` | `workContentPlugin()` → Void → React → Markdown → Tailwind の順でプラグインを登録 |
| `env.ts` / `env.local.sample` | `VITE_API_BASE_URL`、`VITE_TURNSTILE_SITE_KEY`、`VITE_ENABLE_MSW`、`VITE_GITHUB_URL` の定義とサンプル |

## データの流れ

### 1. ビルド時に公開APIを取得して静的コンテンツへ焼き込む

トップ・About・制作実績一覧・制作実績の静的詳細（id `1`〜`9`）は、閲覧時にAPIへ問い合わせません。ビルド時に取得したデータを静的生成へ埋め込みます。

```text
公開API（BE Gateway）
  GET /api/v1/profiles, skills, histories, jobs, licenses, portfolios
  GET /api/v1/portfolios/:id（本文）
        │  vite build の buildStart で取得
        ▼
scripts/work-content-plugin.ts
        │  virtual:public-content / virtual:work-content として提供
        ▼
pages/index.island.tsx ほか ──► 静的HTMLへ焼き込み ──► Cloudflareへ配信
```

- プラグインは [`scripts/work-content-plugin.ts`](../../portfolio-fe/scripts/work-content-plugin.ts) で、接続先は `VITE_API_BASE_URL`（未設定時は本番API）です。取得結果は Valibot スキーマ（`src/lib/content.ts` 等）で検証します。
- 取得に失敗した場合は `src/data/public-content.json` / `src/data/work-content.json` の保存済みスナップショットでビルドを続けます。つまり、スナップショットが古いと、API障害時に古い内容が公開されます。
- 開発サーバー（`pnpm dev`）ではAPIを取得せず、常にスナップショットを使います。ローカルで公開データの見た目を変えたい場合はスナップショット側を更新してください（本番反映の手順は後述）。
- 型は `src/virtual-public-content.d.ts` / `src/virtual-work-content.d.ts` で宣言しています。

閲覧時に通信するのは次の2つだけです。

- `/portfolio/detail/?id=...`（`PortfolioArticle` → `src/lib/content-api.ts` の `getPortfolio`）
- お問い合わせ送信（`ContactForm` → `src/lib/contact-api.ts` → `POST /api/contact`）

### 2. Zenn RSS同期

ブログ記事はビルド時に外部へ取りに行きません。事前に同期した `src/data/zenn.json` を読みます。

```sh
ZENN_USERNAME=<Zennのユーザー名> pnpm --dir portfolio-fe sync:zenn
```

[`scripts/sync-zenn.mjs`](../../portfolio-fe/scripts/sync-zenn.mjs) がユーザー別RSS（`?all=1`）を取得し、[`scripts/zenn-feed.mjs`](../../portfolio-fe/scripts/zenn-feed.mjs) で本人の `/articles/` URLだけを抽出・重複排除して `zenn.json` へ保存します（絵文字・いいね数はZenn APIで補完）。同期に失敗しても前回データがあれば維持します。反映には同期後の再ビルド・デプロイが必要で、自動の定期同期はありません。詳細は [コンテンツ開発手順](content-development.md) を参照してください。

### 3. MSWモック切り替え（dev:mock）

BEやDBを起動せずに画面だけ確認するモードです。

```sh
pnpm --dir portfolio-fe dev:mock
```

- `dev:mock` は `VITE_ENABLE_MSW=true` で Vite を起動します。MSWが有効になるのは開発モードかつこの変数が `true` のときだけ（`src/lib/content-api.ts` の `mockEnabled`）で、本番ビルドでは有効になりません。
- 閲覧時通信（制作実績詳細・ブログのモック記事・問い合わせ）は `src/mocks/` のハンドラーが応答し、問い合わせはモック専用URL `/__mock/contact` で処理されて実APIへは送信されません。画面には「MSW プレビュー」と表示されます。
- 焼き込み済みページ（トップ・About・一覧・静的詳細）はモックでもスナップショット表示のままです。`?mock=empty` / `?mock=error` などのシナリオ切替は、閲覧時通信する画面と問い合わせフォームで効きます。
- `public/mockServiceWorker.js` はMSWの生成物です。MSW更新時は `pnpm exec msw init public --save` で再生成し、手編集しません。

通常の `pnpm dev` は実API（`.env` の `VITE_API_BASE_URL`）へ接続します。`pnpm dev:production` はローカルFEから本番BEを参照するモードで、問い合わせも本番へ送信されるため確認目的以外では使いません。

## どこを触れば何が変わるか

| やりたいこと | 触る場所 | 注意 |
| --- | --- | --- |
| スキルの表示内容（名前・評価・説明・順序）を変える | BEの migration でDBを更新し、`src/data/public-content.json` の `skills.items` も同じ内容に揃える。アイコンは `public/images/skill/` | 表示はビルド時焼き込み。migration適用後にFE再デプロイが必要（下記） |
| スキルカードの見た目・開閉を変える | `src/components/SkillGrid.tsx`（＋ `src/style.css` 等） | 経験年数は `description` 先頭の「経験年数：◯年」行を分離して表示している |
| プロフィール・経歴・職歴・資格を変える | BEの migration（profiles / profile_entries）＋ `public-content.json` の該当部分 | 表示部品は `ProfileIntro.tsx` / `AboutProfile.tsx` |
| 制作実績の本文・一覧を変える | BEの migration（portfolios）＋ `public-content.json` / `work-content.json` のスナップショット | 一覧と静的詳細は焼き込み、`/portfolio/detail/` は閲覧時取得。両方に反映されるよう揃える |
| 制作実績のOGP（タイトル・説明・画像）を変える | `src/data/work-seo.json`、`public/images/og/work-<id>.png` | APIの値ではなくこのファイルが正 |
| ブログ記事を更新する | `sync:zenn` を実行して `src/data/zenn.json` を更新 → 再ビルド・デプロイ | 自動同期はない |
| 問い合わせの入力項目・検証を変える | `src/lib/schema.ts` と `src/components/ContactForm.tsx`、あわせてBEの `portfolio-be/src/schema.ts` | FE・BE双方で同じ制約を持つ。片側だけ変えると送信が弾かれる |
| 問い合わせの送信先・Turnstileを変える | `.env` の `VITE_API_BASE_URL` / `VITE_TURNSTILE_SITE_KEY`（定義は `env.ts`） | 本番値はデプロイ設定側。SecretはFEに置かない |
| ページの文言・構成を変える | `pages/` 配下の該当ファイル | 共通のヘッダー・フッターは `pages/layout.island.tsx` と `SiteNavigation.tsx` |
| 全体の色・余白を変える | `src/styles/_colors.scss` と各CSS（`style.css` / `collections.css` / `home-preview.css` / `profile-contact.css`） | どのCSSが効くかは `pages/layout.island.tsx` の読み込み順を確認 |
| サイト名・外部リンクを変える | `src/lib/site.ts`（GitHub URLは `VITE_GITHUB_URL`） | タイトル・既定metaは `void.config.ts` |
| モックのサンプルデータ・異常系を変える | `src/mocks/handlers.ts` / `src/mocks/profile-contact.ts` | テストでも同じハンドラーを使うため、テストへの影響を確認する |
| 共通UI部品を変える | `src/components/ui/` | Storybook（`pnpm storybook`）で状態を確認できる |

### 公開データを更新するときの順序（重要）

スキル・プロフィール・制作実績などの公開データは、DBを更新しただけでは画面に反映されません。FEはビルド時に公開APIを取得して焼き込むため、次の順序が必要です。

1. BEに新規 migration を追加し、ローカルで検証する（適用済み migration は書き換えない）
2. `src/data/public-content.json`（制作実績本文は `work-content.json` も）を同じ内容に更新する
3. 本番D1へ migration を適用する（自動デプロイでは適用されない。[デプロイ手順](../operations/deploy.md) 参照）
4. その後にFEを再デプロイする（ビルド時に新しいAPIの値が焼き込まれる）

migration の本番適用がFEデプロイより後になると、APIが新しくなっても表示は旧データのままです。その場合は migration 適用後にFEを再デプロイしてください。スキルの更新手順の詳細は [コンテンツ開発手順](content-development.md) にあります。

## 関連ドキュメント

- [バックエンドのディレクトリ構造](../backend/directory-structure.md) — API・DB側の構成
- [コンテンツ開発手順](content-development.md) — MSW、Zenn同期、制作実績・スキルの登録更新
- [FE README](../../portfolio-fe/README.md) / [FE開発規約](../../portfolio-fe/CONTRIBUTING.md)
- 画面仕様書: [トップ](画面仕様書/home.md) / [ブログ](画面仕様書/blog.md) / [制作実績](画面仕様書/portfolio.md) / [制作実績詳細](画面仕様書/portfolio-article.md) / [About](画面仕様書/about.md) / [Contact](画面仕様書/contact.md)
- 実装設計書: [トップ](設計書/home.md) / [ブログ](設計書/blog.md) / [制作実績](設計書/portfolio.md) / [API v1データ](設計書/api-v1-data.md)
- [デザインコンセプト](../design/design-concept.md) / [デザインハーネス](../design/design-harness.md)
- [Cloudflare構成](../operations/cloudflare.md) / [デプロイ手順](../operations/deploy.md)
- [Storybook](../development/storybook.md)
