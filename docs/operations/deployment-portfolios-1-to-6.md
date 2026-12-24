# 旧制作実績 ID 1〜6 の本番反映記録

実施日: 2026-12-19（JST）

## データ

- [旧ポートフォリオ一覧](https://to-you-design.vercel.app/portfolios)と[旧バックエンドの公開シード](https://github.com/takoyan33/next-portfolio-backend-posgre/blob/main/db/seeds.rb)を確認した。
- ID `1`〜`5` を `0012_seed_portfolios_1_to_5.sql` で本番D1へ追加した。競合時は既存行を更新しない。
- ID `6` は既に公開済みのため変更しなかった。
- ID `2` の旧詳細ページは404。公開シードの本文を参照した。シードの不正日付 `2024-02-31` は旧一覧表示の `2024/03/02` に合わせた。
- ID `2` の本文に混入した移行作業の説明は `0013_remove_migration_note_from_portfolio.sql` で除去した。最初の `LIKE` 条件はD1の制限で失敗したため、未適用を確認して `instr` へ修正し、適用した。

## 検証

- ローカルSQLiteへ0012を2回適用して5件、日付・タグ・画像JSON・本文を検証。
- BE check、typecheck、APIテスト49件、build成功。
- 本番公開API `/api/v1/portfolios` は全7件、ID `1`〜`7` を返却。各詳細もMarkdown本文を返却。
- 本番 `/portfolio/` は全7件を表示。ID `2` の詳細本文と4枚の画像も表示できた。
- 0013適用後、ID `2` の公開API本文に404の説明が含まれないことを確認。

Workerの再デプロイは行っていない。既存の公開APIがD1の追加行を読み取る。
