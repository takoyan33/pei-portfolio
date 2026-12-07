# FE開発規約

この規約は `portfolio-fe/` の今後の開発・レビューに適用します。現行の設定は [package.json](package.json)、[biome.json](biome.json)、[tsconfig.json](tsconfig.json) を参照してください。公開環境の構成は [Cloudflare構成](../docs/operations/cloudflare.md) にまとめています。

## 設計方針

- ページの枠とZenn記事情報は静的生成する。制作実績の一覧・詳細はReact IslandからBE APIを取得する。
- 操作が必要な部分だけReact Islandにする。問い合わせ・制作実績・ブログのページ切り替えが対象。
- フォームの入力検証は利用者への案内として実施する。信頼できる検証・保存はBEが担当する。
- FE・BEを1つのリポジトリで管理するが、依存関係・lockfile・デプロイ先は分ける。

## 配置と命名

| 対象                | 配置・命名                                       | 例                   |
| ------------------- | ------------------------------------------------ | -------------------- |
| ページ              | `pages/`、Voidのルーティング規則に従う           | `contact.island.tsx` |
| 作品・記事          | `pages/projects/`、`pages/articles/`、kebab-case | `static-and-api.md`  |
| Reactコンポーネント | `src/components/`、PascalCase                    | `ContactForm.tsx`    |
| UIの基本部品        | `src/components/ui/`、小文字のファイル名         | `button.tsx`         |
| スキーマ・共通処理  | `src/lib/`、camelCaseの関数・変数                | `contactSchema`      |
| テスト              | `tests/*.test.ts`                                | `schema.test.ts`     |

コンポーネントと型はPascalCase、関数・変数はcamelCase、環境変数はUPPER_SNAKE_CASEを使用します。ページのdefault exportはフレームワークの規約に合わせ、それ以外の公開方法は既存ファイルに揃えます。

## TypeScript・フォーマット

- TypeScriptのstrict設定を維持する。型エラーを隠すための `any`、二重キャスト、`@ts-ignore` を追加しない。
- 外部APIのデータは信頼せず、使用する値を検証・絞り込みする。
- インデント、引用符、import順などはBiomeに任せる。手動ルールを別ツールで重ねない。
- CSS・JavaScript・TypeScriptの警告とエラーは、既存分も含めてすべて解消してからPRを提出する。警告の非表示やルール無効化だけで解消扱いにしない。
- 共通化は複数箇所で必要になってから行い、UIと通信処理の責務を分かりやすく保つ。
- `.void/`、`.cloudflare/`、`dist/` などの生成物を直接修正しない。

## UI・アクセシビリティ

独立した共通UIの状態はStorybookで確認できます。`./pnpm-local --dir portfolio-fe storybook`で起動し、`build:storybook`で静的ビルドを確認します。作成時は[Storybookルール](../.codex/rules/storybook.md)を参照してください。

- 既存のCSS変数、Tailwind、`src/components/ui/` を優先して使い、同じ用途の部品を重複させない。
- リンクには `a`、操作には `button` を使う。クリックできる `div` で代用しない。
- 入力欄にlabelを関連付け、項目別エラーと送信結果を読み上げられるようにする。
- キーボード操作、フォーカス表示、見出し構造、画像の代替テキストを保つ。
- モバイル、白背景の維持、動きを減らす設定を確認する。色だけで状態を伝えない。
- UI実装後は320px、375px、768px、1024px、1440px程度の複数のブラウザ幅で実画面を確認し、文字の重なり・はみ出し・意図しない横スクロール・操作不能がないことを確認する。崩れがあれば修正してからPRを出す。
- 送信中は重複操作を抑止し、失敗時は入力を保持する。成功が確認できるまで完了扱いにしない。

## API・フォーム変更

問い合わせの契約は [BE README](../portfolio-be/README.md) を参照します。

- フィールド名・必須条件・文字数制限は `src/lib/schema.ts` とBEの `src/schema.ts` で揃える。現在は共有パッケージを使っていないため、両方を確認する。
- API URLは環境変数から取得する。コンポーネントに本番URLを直接埋め込まない。
- タイムアウト、HTTPエラー、認証期限切れ、接続失敗を扱う。
- Turnstileのトークンを再利用しない。期限切れ・送信後に再取得する。
- API契約の変更時はBE側のテストとドキュメントも同じ変更で更新する。

## コンテンツ

ブログはZennのRSS同期データ、制作実績はBEのD1データを正とします。制作実績本文の構成は自由で、Markdownまたはテキストを使用します。記事追加時は一覧とトップページの導線も更新してください。未検証の成果や個人の実績を事実として記載しません。

現行の作品は固定ルートです。動的ルートを導入する場合は `getPrerenderPaths()` で公開対象を列挙し、直リンクで静的HTMLを取得できることを確認します。

## 環境変数・依存関係

- Node.js 24.22以上の24系、pnpm 10.33.2を使用する。
- 依存追加・更新にはpnpmを使い、`package.json` と `pnpm-lock.yaml` を一緒に管理する。
- 新規取得・CIでは `pnpm install --frozen-lockfile` を使う。別のパッケージマネージャーのlockfileを追加しない。
- `env.ts` に環境変数を宣言する。ローカル値はGit対象外の `.env` に置く。
- `VITE_*` はブラウザに公開される。Secret、個人情報、DB認証情報を設定しない。
- 本番の公開値は `deploy.env` で管理する。値を変えたら再ビルドが必要。

## 変更時の確認

次のコマンドは `portfolio-fe/` 内で実行します。このMacの専用環境を使う場合は、ルートで `./pnpm-local --dir portfolio-fe <コマンド>` に読み替えます。

```sh
pnpm format
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

テストケース名（`describe` / `it` / `test` の説明文）は日本語で記載します。ロジック・入力制約を変更した場合は、正常系と関連する異常系のテストを追加・更新します。文言や軽微なCSS変更だけのために実装をなぞるテストは追加しません。画面変更は該当ページの表示・操作を確認します。

コミットメッセージは日本語で記載し、変更内容を簡潔に表します。

色は原則として `src/style.css` のCSSカスタムプロパティから参照します。同じ色を複数箇所で使う場合は必ず定数化してください。1箇所だけの装飾や外部仕様に合わせる必要がある色は、理由が明確な場合に限り直書きできます。

本番値を使う再公開はルートの `./deploy-fe` で行います。`pnpm build` は公開を行いません。GitHub Actionsも検証のみです。

## コミット・レビュー

変更の目的を一つにまとめ、何が変わるかと確認結果を記載します。コミットメッセージは日本語で記載します。CSS・JavaScript・TypeScriptの警告とエラーが0件であることを確認してください。
