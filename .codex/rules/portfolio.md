# pei-portfolio project rules

このルールは、リポジトリ内の画面・API・データ・ドキュメント変更に適用する。

## 作業順序

1. ユーザー要件を目的、対象、データ、制約、完了条件へ分解する。
2. 関連する既存実装と仕様書を確認し、`docs/frontend/設計書/` または `docs/frontend/画面仕様書/` を先に更新する。
3. `portfolio-fe/` と `portfolio-be/` の責務を守って実装する。
4. UI状態・アクセシビリティ・エラー状態を実装し、操作を追加したらテストも追加する。
5. テストケース名（`describe` / `it` / `test` の説明文）は日本語で記載する。
6. コミットメッセージは日本語で記載し、変更内容を簡潔に表す。
7. カラーは原則として定数から参照する。同じ色を複数箇所で使う場合はCSSカスタムプロパティ等へ定義し、1箇所だけの装飾や外部仕様に合わせる色だけ直書きを許可する。
8. FE/BEのcheck、typecheck、test、buildを変更範囲に応じて実行する。
   CSS・JavaScript・TypeScriptの警告とエラーは既存分も含めて0件にする。
9. `codex/` ブランチへcommitし、既存の未マージPRがあれば更新、マージ済みなら新しいPRを作成する。

## データと本番

- サンプルデータと本番データを明示的に区別する。
- 本番D1は直接編集せず、再実行可能なmigrationで変更する。
- 実装変更後は、ビルド成功を確認して変更対象をCloudflare本番へデプロイする。公開結果を報告する。本番DB変更は個別にユーザーの依頼がある場合のみ実行する。
- 本番データをローカル表示する場合は `dev:production` を使い、問い合わせなどの書き込みを行わない。

## 参照先

- 作業Skill: `.codex/skills/portfolio-workflow/SKILL.md`
- ハーネスルール: `.codex/rules/harness-engineering.md`
- ハーネスSkill: `.codex/skills/harness-engineering/SKILL.md`
- 開発フロー: `docs/development/development-flow.md`
- デザインハーネス: `docs/design/design-harness.md`
- FE規約: `portfolio-fe/CONTRIBUTING.md`
- BE規約: `portfolio-be/CONTRIBUTING.md`
- CI: `.github/workflows/ci.yml`
- FE設計: `docs/frontend/設計書/`
- FE画面仕様: `docs/frontend/画面仕様書/`
