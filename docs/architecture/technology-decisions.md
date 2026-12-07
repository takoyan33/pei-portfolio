# 技術選定理由

作成日: 2026-12-05

[READMEに戻る](../../README.md) / [アーキテクチャ図](../../README.md#アーキテクチャ) / [画面設計・仕様書](../../README.md#設計書画面仕様書)

## この文書の位置づけ

過去の [nextjs-portfolio](https://github.com/takoyan33/nextjs-portfolio) と [pei-portfolioの従来版](https://github.com/takoyan33/pei-portfolio) を参考にした再構築について、現在の要件と実装に基づいて技術選定理由を整理します。各技術を選んだ背景と、受け入れた制約・見直し条件をまとめています。

代替案の記述は要件との適合性を比較したもので、すべての候補を実装・ベンチマークした記録ではありません。性能改善率や運用実績を示すものでもありません。内部Worker分離・問い合わせの再送対策など、本番未反映の実装を含みます。反映状況は [ネットワーク設計書](../operations/cloudflare-network-resilience-plan.md) を参照してください。

## 1. 選定の前提

- 制作実績・技術記事・プロフィールを読みやすく紹介する。ログインや複雑な管理画面は現在の対象外。
- 静的に配信できる画面と、データ取得・保存が必要な処理を分ける。
- 制作実績の本文は自由な構成とし、ブログ本文はZennで公開する。
- 問い合わせは入力確認・ボット対策・保存・失敗時の再送まで扱う。
- 月額0円の無料枠を前提にし、個人開発で扱うサービスや運用作業を増やしすぎない。
- 仕様・設計・コード・テストを同じリポジトリから確認できるようにする。

無料枠は無制限ではなく、契約プランと利用量の確認が必要です。料金・上限・上限到達時の方針は [費用と今回の範囲](../operations/cloudflare-network-resilience-plan.md#1-今回の範囲と費用) にまとめています。

## 2. 選定の一覧

| 領域 | 採用 | このプロジェクトでの主な理由 | 受け入れた制約 |
| --- | --- | --- | --- |
| 画面構成 | Void + React | 静的ページと操作が必要な部分を分け、Reactの部品を使う | API依存の表示にはJavaScriptが必要 |
| 言語・ビルド | TypeScript + Vite | FE・BEで型を使って変更を確認し、開発・ビルドを揃える | 型だけでは外部入力を検証できない |
| UI | CSS + Tailwind関連ユーティリティ | 共通部品の見た目・バリエーションを管理する | CSS規則とクラス指定の併用に整理が必要 |
| フォーム | React Hook Form + Valibot | 入力状態と検証ルールを分け、確認画面とAPI検証につなぐ | FE・BEのスキーマ整合を維持する必要がある |
| API | Hono | 小規模なAPIをルート・ミドルウェア単位で構成する | 認証・権限・運用機能は別途設計する |
| 保存 | D1 + Drizzle ORM | SQLの制約を使い、Workerからデータを扱う | D1固有のAPI・制限への依存がある |
| 配信・接続 | Workers + Service Binding | 配信基盤を揃え、公開入口とDB権限を分離する | Cloudflare共通障害への独立した冗長化にはならない |
| ボット対策 | Turnstile | 問い合わせ保存前にサーバー側で検証する | 認証サービス停止時は受付を継続できない |
| コンテンツ | Zenn RSS + Markdown | 記事の二重管理を避け、制作記録は自由に書ける | Zenn一覧の更新には同期・再ビルドが必要 |
| 品質確認 | MSW + Vitest + Biome + GitHub Actions | APIの異常系を再現し、変更時のチェックを継続する | モックだけでは本番環境の動作を保証できない |

## 3. フロントエンド

### Void + React：静的配信と画面内の操作を分ける

このサイトでは、ページ枠・紹介文・同期済み記事一覧を静的生成し、並び替え・タブ・フォームなどの操作をReact Islandで実装しています。閲覧のたびに必要のないサーバー処理を増やさず、画面内の状態はReactで管理する方針に合うため、この構成を採用しました。

Voidが利用できる環境であり、静的サイトをCloudflare Workersへ配信する構成との親和性が高いことから、Void + Reactを採用しました。ページ枠や記事一覧を静的に生成し、React Islandで必要な操作だけをクライアント側に切り出せるため、Cloudflareの静的アセット配信を活かしながら、独立したHono APIとの責務も分けられます。今後、リクエストごとのサーバー描画やログイン状態に応じたページ生成が必要になった場合は、描画方式とフレームワークを再評価します。

制作実績・プロフィールはクライアントからAPI取得するため、JavaScript無効時やAPI障害時に全データを表示できるわけではありません。詳細の検索流入や初期HTMLへの本文掲載が重要になった場合は、対象ページの事前生成などを検討します。速度・SEOの優位性は本番計測前に断定しません。

実装: [静的出力設定](../../portfolio-fe/void.config.ts) / [API取得・応答検証](../../portfolio-fe/src/lib/content-api.ts)

### TypeScript + Vite：型と実行時の検証を使い分ける

FE・BEをTypeScriptで記述し、UIのプロパティ、データ形状、Worker Bindingの変更を型チェックで確認します。Viteを開発・ビルドに使用し、BEではCloudflareプラグインによって公開・内部Workerをローカルで起動します。

TypeScriptの型はAPI応答や入力値の正しさを実行時に保証しません。そのため、JSONは検証前に信用せずValibotで確認します。現在はFE・BEが別パッケージで、API型やスキーマの共有パッケージは導入していません。契約の変更箇所が増えたら、共有スキーマや契約テストの導入を検討します。

実装: [FE package.json](../../portfolio-fe/package.json) / [BEのVite設定](../../portfolio-be/vite.config.ts)

### UI：共通部品と画面固有のCSSを分ける

Buttonなどの共通部品ではclass-variance-authorityでバリエーションを定義し、clsx・tailwind-mergeでクラスを組み立てます。画面全体のレイアウトは独自CSSも使用しており、すべてをTailwindのユーティリティで記述しているわけではありません。

大規模なUIキットを新たに導入するより、現在必要な部品と白背景の画面設計に合わせて構成しています。一方、部品数が増えた場合は状態・フォーカス・キーボード操作を個別に保守する負担が増えます。共通化の範囲とアクセシビリティの検証方法を見直す必要があります。

実装: [Button](../../portfolio-fe/src/components/ui/button.tsx) / [FE開発規約](../../portfolio-fe/CONTRIBUTING.md)

### React Hook Form + Valibot：入力・確認・送信の責務を整理する

問い合わせでは、React Hook Formで入力状態を扱い、Valibotで入力ルールを定義しています。入力確認の時点では名前・メール・本文を検証し、送信時には受付IDとTurnstileトークンも必要とする構成です。BEでも再検証することで、ブラウザの検証を通らない直接リクエストを扱います。

手書きの判定をイベントごとに置く方法と比べ、ルールと画面操作を分けて確認しやすくしています。Valibotと別のスキーマライブラリの速度・サイズ比較は行っていません。FE・BEのルールは現状別ファイルのため、片側だけ変更しない運用が必要です。

実装: [フォーム](../../portfolio-fe/src/components/ContactForm.tsx) / [FEスキーマ](../../portfolio-fe/src/lib/schema.ts) / [BEスキーマ](../../portfolio-be/src/schema.ts)

## 4. バックエンド・インフラ

### Hono：公開APIに必要な処理を明示する

APIの用途は、制作実績・プロフィールの取得と問い合わせ受付です。Honoのルートとミドルウェアを使い、CORS、本文サイズ、入力、ヘッダーをそれぞれ確認できるようにしています。Workers向けの開発方法が公式に示されていることも、配置先と合わせる理由になります。[Hono公式：Cloudflare Workers](https://hono.dev/docs/getting-started/cloudflare-workers)

単一のfetchハンドラーへ全処理を書く案や、より多機能なバックエンドフレームワークを使う案に対し、今回はAPIの責務に合わせた構成にしています。管理画面、複雑な認可、メール配信などは自動で備わるものとして扱わず、必要になった時点で設計します。

実装: [公開Gateway](../../portfolio-be/src/index.ts) / [内部Worker](../../portfolio-be/src/internal.ts)

### D1 + Drizzle ORM：保存の整合性をDBでも守る

問い合わせ、制作実績、プロフィールは構造化したデータとして保持し、SQLによる絞り込み・並び替え・一意制約を使います。WorkerからBindingでアクセスできるD1を選ぶことで、現在のCloudflare構成内で保存処理を組み立てています。[D1公式：Database API](https://developers.cloudflare.com/d1/worker-api/d1-database/)

静的JSONだけでは問い合わせを保存できず、制作実績の更新にも再ビルドが必要になります。外部DBを採用する案もありますが、現在の要件では接続先や運用対象を増やさない構成を優先しました。将来、別基盤への移行やD1の制約を超える処理が必要になった場合はDBを再選定します。

Drizzleはスキーマ定義と公開データの読取に使用します。問い合わせの冪等保存ではD1のprepared statementとbatchを直接使い、UNIQUE制約付きINSERTと保存内容の照合をトランザクションで行います。すべてのDB処理をORMに統一するより、この保存条件を明示することを優先しています。D1のbatchはトランザクションとして実行されます。[D1公式：batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)

受け入れた制約は、D1固有のAPIへの依存と、DB障害時に問い合わせを受け付けられないことです。SQLiteテストの成功を本番D1の負荷・同時実行検証の代わりにはしません。

実装: [DBスキーマ](../../portfolio-be/src/db.ts) / [冪等保存](../../portfolio-be/src/internal.ts) / [追加マイグレーション](../../portfolio-be/migrations/0004_contact_submission_id.sql)

### Workers + Service Binding：公開入口とDB権限を分離する

FEの静的配信とBEのAPIをWorkersに配置し、内部WorkerだけにD1 Bindingを渡します。GatewayはTurnstile検証と公開APIの中継を担当します。Service Bindingは公開URLを経由せずWorker同士を呼び出せるため、この権限分離に採用しています。[Cloudflare公式：Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

単一Workerで完結させる案より設定と公開順序は増えますが、公開入口にDB権限を持たせない境界を作れます。内部Workerのworkers.devとpreview URLを無効にし、不要なRouteやDomainも公開しない方針です。CORSだけで内部処理を保護する構成にはしません。

これはネットワークのプライベートサブネットや独立した障害対策ではありません。Cloudflare全体の障害、DB停止、無料枠上限には別の対応が必要です。VPCやQueuesは現要件に対して運用項目が増えるため導入せず、同期保存・失敗表示・手動再送を採用しています。

実装: [Gateway設定](../../portfolio-be/cloudflare.config.ts) / [内部Worker設定](../../portfolio-be/vite.config.ts) / [ネットワーク設計](../operations/cloudflare-network-resilience-plan.md)

### Turnstile：ブラウザの確認だけで保存を許可しない

問い合わせのボット対策としてTurnstileを使用し、BEから検証APIを呼び出します。成功フラグに加えhostname・actionを確認し、不正なトークンや検証失敗時は保存しません。Origin確認と入力検証も別に実行します。

Turnstileはユーザーの本人認証やスパム完全排除の保証として扱いません。外部検証への依存が増えるため、停止・期限切れ時には入力を保持し、再確認を案内します。再送は新しいトークンで検証し、保存の重複は受付IDとDB制約で防ぎます。

実装: [サーバー側検証](../../portfolio-be/src/index.ts) / [問い合わせ仕様](../frontend/画面仕様書/contact.md)

## 5. コンテンツと品質確認

### Zenn RSS + Markdown：記事と制作記録を別の要件として扱う

ブログはZennの記事へ誘導するため、独自の投稿APIや本文DBを作らず、RSSの同期結果を静的表示します。閲覧時のZenn通信を避けられる一方、新しい記事の反映には同期・再ビルド・公開が必要です。現在は自動定期同期を導入していません。

制作実績は設計背景などを自由に記述するため、本文をMarkdownまたはテキストで保存します。一覧向けの共通項目と詳細本文を分け、記録内容を固定テンプレートに縛らない方針です。CMSを導入する案は、ブラウザでの編集や複数人の承認フローが必要になった段階で再検討します。

実装: [Zenn同期](../../portfolio-fe/scripts/sync-zenn.mjs) / [ブログ設計](../frontend/設計書/blog.md) / [制作実績設計](../frontend/設計書/portfolio.md)

### MSW + Vitest：APIの正常系・異常系を再現する

MSWを使い、通信コードを通してサンプルデータやエラー・遅延を再現します。ブラウザとNode.jsで通信をモックできる仕組みのため、実APIや個人情報を用意せず画面を確認する用途に採用しています。[MSW公式](https://mswjs.io/docs/)

Vitestでは入力検証、API応答、RSS解析、同じ受付IDでの再送などを確認します。DBの制約はSQLiteを使って検証します。MSWは開発時だけ有効にし、問い合わせのモックには専用パスを使用します。

これらは本番Turnstile・D1・Worker間通信の完全な再現ではありません。本番反映時の疎通確認と、今後の実ブラウザE2Eテストは別に扱います。

実装: [MSW起動・APIクライアント](../../portfolio-fe/src/lib/content-api.ts) / [FEテスト](../../portfolio-fe/tests) / [BEテスト](../../portfolio-be/tests)

### Biome・pnpm・GitHub Actionsと単一リポジトリ

FE・BEのAPI契約と設計書をまとめて変更・レビューできるよう、単一リポジトリに置いています。ただし、pnpm workspaceによる共有パッケージ構成ではなく、それぞれがpackage.jsonとlockfileを持ち、個別にビルド・公開します。

pnpmのlockfileとCIのfrozen installで依存解決を固定し、Biomeのチェック、TypeScriptの型チェック、Vitest、ビルドをFE・BEごとに実行します。自動公開は未設定で、DB移行とWorkerの公開順序を確認して反映します。

現状の制約として、package.jsonには `latest` 指定があり、Cloudflareの一部ツールにはRC版を使用しています。lockfileを保った通常インストールと、依存更新は分けて扱う必要があります。スキーマの重複、依存更新の互換性、既存CSSのLint警告は継続して改善する対象です。

実装: [CI](../../.github/workflows/ci.yml) / [FE開発規約](../../portfolio-fe/CONTRIBUTING.md) / [BE開発規約](../../portfolio-be/CONTRIBUTING.md)

## 6. 選定を見直す条件

| 要件・状況の変化 | 見直す対象 |
| --- | --- |
| 制作実績の本文を初期HTMLに含めたい | API取得と静的生成・サーバー描画の分担 |
| ログイン・管理画面・複雑な認可が必要 | FEの描画方式、認証・認可、API構成 |
| DB停止中も問い合わせを受け付けたい | Queue・再試行・DLQ・監視と許容コスト |
| API契約の変更や共有ロジックが増える | 共有スキーマ、契約テスト、workspace構成 |
| 編集担当者や承認フローが増える | CMS・管理機能・公開フロー |
| Cloudflare共通障害への継続性が必要 | 別基盤のバックアップ・復旧・配信と運用費用 |
| パフォーマンスが要件を満たさない | 実測に基づく取得方法・キャッシュ・バンドル構成 |

現在の採用技術を固定的な正解とせず、要件、実測値、保守負担に変化があった場合に再評価します。
