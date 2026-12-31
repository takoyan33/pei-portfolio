# ブログ・制作実績の開発とMSW

更新: 2026-11-28。実装はローカルで確認済み。本番へのAPI公開・D1移行は別途必要です。

## 画面

- `/blog/`: Zenn記事一覧。9件ずつのページ切り替え、別の記事の紹介、元記事への外部リンク。
- `/portfolio/`: BEから取得する制作実績一覧。新しい順／古い順、空状態、エラーと再試行。
- `/portfolio/detail/?id=pei-portfolio`: 自由な本文の詳細。Markdown／テキスト対応。
- Homeの制作実績・ブログ欄、共通ナビも同じ取得元と新画面へ接続。
- `/articles/`（実装のノート）は記事一覧（`/blog/`）からリンクして残しています。`/projects/portfolio/` と重複する `/portfolio/works/<id>/` は削除し、`public/_redirects` で正規URLへ301リダイレクトします。

## MSWで画面を見る

リポジトリルートで実行します。

```sh
./pnpm-local --dir portfolio-fe dev:mock
```

[ブログ](http://127.0.0.1:5173/blog/) / [制作実績](http://127.0.0.1:5173/portfolio/)

この起動方法ではBE不要です。画面に「MSW プレビュー」を表示し、実績2件とブログ12件のサンプルを返します。サンプル記事のリンク先はZenn公式のRSS説明ページです。本人の記事や実績として扱いません。

| URL | 確認内容 |
| --- | --- |
| `/blog/?page=2` | 2ページ目・戻る操作 |
| `/portfolio/?order=old` | 古い順 |
| `/portfolio/detail/?id=sample-portfolio` | Markdown本文 |
| `/portfolio/detail/?id=sample-text` | テキスト本文 |
| `/portfolio/detail/?id=missing` | 詳細404 |
| `/blog/?mock=empty` または `/portfolio/?mock=empty` | 0件 |
| `/blog/?mock=error` または `/portfolio/?mock=error` | 503相当・再試行 |

`mock=error` のまま再試行すると再び失敗します。正常系へ戻すにはクエリを除去して再読み込みします。

MSWは `import.meta.env.DEV` と `VITE_ENABLE_MSW=true` の両方を満たす場合のみ開始し、開始完了後に通信します。通常のdev・本番ビルドでは実APIに接続します。問い合わせはモック専用URL `/__mock/contact` で処理し、実APIへは送信しません（2026-11-30追加）。APIハンドラーは `src/mocks/handlers.ts`、ブラウザ起動は `src/mocks/browser.ts`。テストでは同じハンドラーを `msw/node` で使用します。

MSW更新時は `pnpm exec msw init public --save` でWorkerスクリプトも更新します。生成された `public/mockServiceWorker.js` は手編集・Biome整形の対象外です。

## Zennの実記事を同期する

同期は手動です。記事を公開したら次を実行し、`src/data/zenn.json` の変更をコミット・マージします（マージでFEが再デプロイされ反映されます）。

```sh
ZENN_USERNAME=643866 ./pnpm-local --dir portfolio-fe sync:zenn -- --strict
./pnpm-local --dir portfolio-fe build
```

[Zenn公式のRSS仕様](https://zenn.dev/zenn/articles/zenn-feed-rss)に基づき、ユーザー別RSSの `?all=1` を取得します。本人の `/articles/` URLのみ採用し、本・スクラップは含めません。公開日順・URL重複排除後に `src/data/zenn.json` へ保存します。絵文字・いいね数は記事APIで補完します。

同じアカウントの前回成功データがあれば、通信失敗時はそれを維持し警告します（初回失敗は異常終了）。`--strict`（または `ZENN_SYNC_STRICT=1`）を付けると失敗を隠さず異常終了するため、同期手順ではこちらを使います。

鮮度はCIで確認します。最終同期（`syncedAt`）から14日超で警告アノテーション、45日超・日時不正でCI失敗になります（`pnpm --dir portfolio-fe check:zenn`、判定は `scripts/zenn-freshness.mjs`）。警告が出たら上記同期を実行してください。

定期同期は未導入です。導入する場合は、週1回 `schedule` で `sync:zenn -- --strict` を実行し、差分があれば `zenn.json` をコミット（`contents: write` が必要）するか、同期済みデータで再デプロイするワークフローを別途追加してください。ワークフローファイルの追加にはGitHub Appの権限確認が必要です。

## 画像の最適化（WebP派生）

制作実績画像（`public/images/portfolio/*.png`）とプロフィール画像は、元PNGを残したまま640/1280px幅（プロフィールは260/400px）のWebP派生を生成し、`<picture>` のsrcsetで表示幅に応じて配信します。対応表は `src/data/image-variants.json` で、対応表にない画像は元画像のまま表示されます。拡大ダイアログとOGP画像は元のPNGを使います。

WebP派生はリポジトリへコミットせず、`scripts/optimize-images.ts` のViteプラグインがdev/build時（`void deploy` のビルド含む）に生成します。生成済みで元PNGより新しい派生は再生成しないため、ローカル再ビルドではほぼ時間は増えません（CIなど生成物がない環境では数秒〜十数秒増えます）。SVGに埋め込まれたラスタ画像（`new-portfolio.svg` / `pei-architecture.svg`）も、元ファイルは書き換えず、ビルド成果物とdev配信で1600px幅WebPへ差し替えた版を使います（変換済みは再圧縮しません）。

新しいPNGを追加・差し替えたら次を実行し、更新された対応表（`src/data/image-variants.json`）だけをコミットしてください。生成されたWebPは `.gitignore` 済みです。

```sh
./pnpm-local --dir portfolio-fe optimize:images
```

## 実APIで確認する

1. BEのローカルD1へマイグレーションと紹介データを登録します（下記）。
2. `./pnpm-local --dir portfolio-be dev` でAPIを起動します。
3. FEの `.env` に `VITE_API_BASE_URL=http://localhost:8787`、`VITE_ENABLE_MSW=false` を設定し、`./pnpm-local --dir portfolio-fe dev` で起動します。
4. `http://localhost:5173` を開きます。BEのローカルCORS許可Originはlocalhostです。

## 制作実績の登録・更新

BEの `content/portfolio.json` が入力例です。本文は `content.format`（markdown/text）と `content.body`、公開は `published`。見出し・構成の指定はありません。画像は管理済みHTTPS URLを本文かthumbnailに設定します。

公開APIは読み取り専用。CLIは入力検証後にSQLバッチJSONを生成するだけで、自動的にDBへ送信しません。同じIDは上書き更新されるため、生成内容と対象IDを確認します。

```sh
./pnpm-local --dir portfolio-be exec node scripts/portfolio-sql.mjs content/portfolio.json > /tmp/portfolio-query.json

# ローカルのみ。contactsを含む既存テーブルは変更しない
./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
./pnpm-local --dir portfolio-be exec cf d1 raw \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --local --batch @/tmp/portfolio-query.json
```

現在のcf CLIではローカル `d1 query` が未対応のため `d1 raw` を使います。自由本文は最大100,000文字、IDは英小文字・数字・ハイフン、日付は実在するYYYY-MM-DD。タグ・担当範囲は省略可能。本文の生HTMLを描画せず、リンク・画像のURLを制限します。

## スキルの登録・更新

公開スキルは4分類（`front` / `back` / `infra` / `other`）で27件（Frontend 8・Backend 6・Infra 4・Other 9）です。2026-12-27に、Neon側（nextjs-portfolio、2026-12-25更新）の現行値を正として合わせ直しました（migration `0021_sync_skills_from_neon.sql`）。次回以降も、どちらを正とするか決めてから同期し、古い値で新しい値を上書きしないでください。

スキルカードでは、`description` 先頭の「経験年数：◯年」行を分離し、閉じた状態でも名前・評価の下に経験年数を表示します。カードを開いたときの詳細側に、区分に応じて「実務経験有」「個人開発経験有」ラベルと説明文を表示します（migration `0028`）。閉じた状態ではラベルを表示しません。開いたときの説明文からはその行を除くため、経験年数を重複表示しません。経験年数の行がない場合は説明文だけを表示します。

更新するときは、次の4点を同じ変更で揃えます。

1. **migration**: `portfolio-be/migrations/` に新規SQL（連番_内容.sql、再実行可能なupsert）を追加します。適用済みmigrationは書き換えません。本番D1は直接編集せず、[デプロイ手順](../operations/deploy.md)の第4章に従ってローカル検証後に本番適用します。自動デプロイではmigrationは適用されません。
2. **フォールバックスナップショット**: `portfolio-fe/src/data/public-content.json` の `skills.items` を同じ内容に更新します。API取得失敗時の表示と静的生成に使われ、反映には再ビルド・デプロイが必要です。
3. **アイコン**: `portfolio-fe/public/images/skill/{category}/` にSVGを置き、`icon` にはカテゴリからの相対パス（例: `front/voidzero.svg`、`other/openai.svg`、`other/atlassian.svg`）を設定します。全件のファイル実在を確認してください。
4. **テスト**: `portfolio-be/tests/public-skills-seed.test.ts`（migration適用後の件数・並び順・主要値）と `portfolio-fe/tests/skill-grid.test.tsx`（経験年数表示）を更新し、FE・BEの `check` / `typecheck` / `test` を実行します。

各スキルの項目は `id`（`front-1` など分類接頭辞付き）、`category`、`name`、`rating`（0〜4の整数）、`description`（1行目「経験年数：◯年」、2行目以降が説明文）、`icon`、`workExperience`（実務経験有ラベル）、`personalExperience`（個人開発経験有ラベル）、`sortOrder`、`published` です。表示順は分類ごとの `sortOrder` です。MSWモック（`portfolio-fe/src/mocks/profile-contact.ts`）は架空データのため実スキルに合わせる必要はありませんが、経験年数表示の確認用に「経験年数：1年」の行を含めています。

本番反映後は、公開GET `GET /api/v1/skills` の件数・経験年数・説明文と、トップのスキルカード（閉じた状態の経験年数、開閉時の説明文）を確認します。FE のスキル表示はビルド時に公開 API から取得して焼き込むため、migration の本番適用がマージ＋自動デプロイより後になった場合は、API が新しくなっても表示は旧データのままです。その場合は migration 適用後に FE を再デプロイしてください（[デプロイ手順](../operations/deploy.md)第4章）。

## API契約

| メソッド・パス | 内容 |
| --- | --- |
| `GET /api/portfolios?order=new` | `{ items, total }`。公開済みの全件、本文なし |
| `GET /api/portfolios?order=old` | 古い順。同日はID昇順 |
| `GET /api/portfolios/:id` | 一覧項目と `content: { format, body }` |

不正order・重複orderは400、未存在・非公開詳細は404、DB異常は503。エラー形式は `{ error: { code, message } }`。公開データの非公開化を反映するため `Cache-Control: no-store`。問い合わせAPIの形式は変更していません。

## 公開前の作業

ローカル確認後、対象を確認して本番D1へ0002を適用し、必要な作品を登録、BEを公開してからFEを公開します。ブログの実データ同期も先に行います。MSWのサンプルは本番に表示されません。本作業では本番デプロイやGit pushは行っていません。

制作実績本文は閲覧時取得なので初期HTMLには含まれません。個別の検索掲載・OGPが必要な場合はSSR／静的生成の追加が必要です。

参照: [MSWのブラウザ導入手順](https://mswjs.io/docs/integrations/browser)

## 今回の検証結果

- FE 21件・BE 17件のテスト、両方の型チェック・ビルドに成功。
- FEのLintは既存style.cssの警告9件が残存（エラーなし）、BEは警告・エラーなし。
- ブラウザで白背景、日本語、制作実績の並び替え・Markdown詳細、ブログのページ切り替えと戻る操作、375px表示、エラー・再試行を確認。
- ローカルD1へ0002適用・紹介データ登録後、実APIの一覧・詳細JSONを取得。
- Zenn RSSパーサーはテスト済み。本人アカウントが未設定のため実記事同期は未実施。


## About・Contact（2026-11-30追加）

同じ `dev:mock` で `/about/` と `/contact/` も確認できます。

| 画面 | 確認用クエリ |
| --- | --- |
| About | `?mock=empty`（0件）、`?mock=partial`（資格だけ失敗）、`?mock=error`（全領域失敗）、`?mock=slow`（3秒遅延） |
| Contact | `?mock=invalid`（400）、`?mock=error`（503）、`?mock=network`（通信切断）、`?mock=timeout`（15秒超過） |

問い合わせは架空の情報を入力し、確認画面で「モック認証を完了する」を押してから送信します。編集へ戻ると値を保持し、認証は解除します。失敗時も値を保持し、再認証が必要です。成功は同一ページで案内し、自動リダイレクトしません。通常モードでは実Turnstileを使用し、BEの検証処理に変更はありません。

MSWは開始完了後にモック専用パスへ通信します。開始失敗時は送信不可。MSWのリクエストログはquiet設定で無効化しています。本番ビルドではモック認証・ハンドラーを除去します。タイムアウトは「受付状況を確認できませんでした」と案内し、自動再送しません。

Aboutの紹介文は `portfolio-fe/src/lib/profile.ts` をHomeと共有。経歴・職歴・資格はそれぞれ `/api/histories`・`/api/job`・`/api/licenses` から取得し、公開済みだけ返します。本人データは未提供のため実DBには登録していません。MSWの経歴・資格を本人の情報として転記しないでください。

### プロフィールの保存領域

新規 `portfolio-be/migrations/0003_profile.sql` で `profile_entries` を追加しました。ローカルへの適用は以下です。

```sh
./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
  1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
```

| カラム | 意味 |
| --- | --- |
| id | 一意なID |
| kind | history / career / license |
| start_date | YYYY-MM。資格では取得年月 |
| end_date | 任意のYYYY-MM。開始年月以降 |
| title | 活動・職歴の見出し、または資格名（1〜200文字） |
| description | プレーンテキスト、最大10,000文字 |
| published | 0=下書き（標準）、1=公開 |

登録は本人確認済みの情報をD1管理画面またはバインドパラメーター付きSQLで行います。公開POST・管理画面は追加していません。年月や公開状態はDB制約でも検証し、ID重複は主キー制約で拒否します。既存のcontactsには変更しません。

本番反映時は0003の適用・BE公開後にFEを公開します。この実装ではローカルのみ適用しており、本番デプロイ・pushは行っていません。
