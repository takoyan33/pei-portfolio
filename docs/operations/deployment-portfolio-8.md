# 制作実績 ID 8 の本番反映記録

実施日: 2026-12-19（JST）

## 対象

- [参照元の作品ページ](https://to-you-design.vercel.app/portfolios/8)
- `portfolio-be/migrations/0014_seed_portfolio_ec_api.sql`
- Cloudflare D1 `portfolio-contacts` の公開作品ID `8`

## 実施と確認

- 本番D1でID `8` がなく、未適用マイグレーションが0014のみと確認して適用した。
- ローカルSQLiteへ同じSQLを2回適用しても1件であることを確認した。
- BE check、typecheck、APIテスト49件、build成功。
- 本番 `GET /api/v1/portfolios` は全8件、ID `8` の詳細GETはタイトル・日付・タグ・Markdown本文を返却。
- 本番の制作実績一覧にID `8` のカード、詳細ページに本文と画像1枚が表示され、画像の読み込みも成功。

Workerの再デプロイは行っていない。既存の公開APIがD1の追加行を読み取る。
