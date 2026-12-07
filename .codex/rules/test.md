# テストルール

対象: `portfolio-fe/tests/`、`portfolio-be/tests/`とStorybookのストーリー。

- FE/BEともVitestを使用し、既存の`tests/*.test.ts(x)`配置と命名に合わせる。
- `describe`、`it`、`test`の説明文は日本語にする。
- 実装の行をなぞるテストを増やさず、操作、入力、表示、API応答の振る舞いを検証する。
- FEの外部APIは既存のMSWハンドラーを優先して再現する。BEは既存のテストパターンでD1や外部依存を隔離する。
- 正常系と変更に関連するエラー、空、境界条件を確認する。件数のノルマは設けない。
- 実行はルートから`./pnpm-local --dir portfolio-fe test`、`./pnpm-local --dir portfolio-be test`。未導入のPlaywrightやカバレッジ用コマンドを前提にしない。
- Storybookは状態の目視確認用で、単体テストや実ページの確認も必要に応じて行う。
