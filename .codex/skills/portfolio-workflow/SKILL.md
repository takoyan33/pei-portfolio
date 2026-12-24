---
name: portfolio-workflow
description: このリポジトリの機能追加・修正を、要件整理、設計書更新、実装、検証、PR作成まで一貫して進める。
metadata:
  short-description: 要件からPRまでのポートフォリオ開発フロー
---

# Portfolio workflow

利用するエージェント: Codex

実装前の要件カード、停止条件、評価チェックは [harness-engineering](../harness-engineering/SKILL.md) を参照する。

このSkillは、`pei-portfolio` の画面・API・データ・ドキュメント変更を依頼されたときに使う。目的は、実装だけで終わらせず、仕様とレビュー可能なPRまで揃えること。

## 必須フロー

1. **要件を洗い出す**
   - ユーザーの依頼を目的、対象画面/API、データ、制約、完了条件に分解する。
   - 既存実装、関連する画面仕様書・設計書、README、API契約を検索する。
   - 不明点が結果を大きく変える場合だけ確認する。サンプルデータか本番データかは明示的に区別する。

2. **仕様書を先に更新する**
   - 既存の設計書・画面仕様書を優先し、対象がなければ `docs/frontend/設計書/` または `docs/frontend/画面仕様書/` に追加する。
   - UI状態、操作、アクセシビリティ、データフロー、エラー状態、レスポンシブ方針を記録する。
   - 実装と異なる古い記述を残さない。図がある仕様はMermaidなど既存形式で更新する。

3. **実装する**
   - FEは`portfolio-fe/`、BEは`portfolio-be/`の責務を守る。
   - 既存のAPI契約・バリデーション・MSWパターンを再利用する。
   - 本番D1を変更する場合は、直接編集せず、再実行可能なマイグレーションを追加する。
   - 外部画像や外部APIを使う場合は、URLの安全性、ライセンス、失敗時表示を確認する。

4. **検証する**
   - 変更範囲に応じて、Biome、typecheck、テスト、FE/BE buildを実行する。
   - UI操作を追加した場合は、初期状態と操作後状態をテストする。テストケース名（`describe` / `it` / `test` の説明文）は日本語で記載する。Island/Hydrationが必要な画面では、インタラクティブに読み込まれていることも確認する。
   - コミットメッセージは日本語で記載し、変更内容を簡潔に表す。
   - カラーは原則として定数から参照し、複数箇所で使う色を直書きしない。1箇所だけの装飾や外部仕様に合わせる色は直書き可とする。
   - 本番データやCloudflareを変更した場合は、適用結果とGETエンドポイントを読み取り専用で確認する。

5. **PRを作成・更新する**
   - `codex/` 接頭辞の作業ブランチを使う。既存の未マージPRがあれば同じブランチへpushし、重複PRを作らない。
   - 既存PRがマージ済みなら、後続変更用の新しいPRを作る。
   - PR本文には変更内容、仕様書の更新、検証結果、CSS・JavaScript・TypeScriptの警告とエラーが0件であること、本番反映の有無を記載する。
   - `gh pr view` / `gh pr list` でPR URLと状態を確認してから報告する。

## 公開・本番変更の境界

- PR作成と検証は通常の実装フローに含める。
- 実装変更後はビルド成功を確認し、変更対象をCloudflare本番へデプロイする。公開結果を確認して対象と結果を明記する。本番D1マイグレーションとその他の外部サービスへの書き込みは、個別の依頼がある場合だけ行う。
- ローカルから本番データを参照する場合は、`./pnpm-local --dir portfolio-fe dev:production` を使えるが、問い合わせPOSTなどの書き込みを発生させない。

## リポジトリ固有の確認先

- トップ設計書: `docs/frontend/設計書/home.md`
- トップ画面仕様書: `docs/frontend/画面仕様書/home.md`
- FE規約: `portfolio-fe/CONTRIBUTING.md`
- BE規約: `portfolio-be/CONTRIBUTING.md`
- CI: `.github/workflows/ci.yml`
- FE検証: `./pnpm-local --dir portfolio-fe run check`、`typecheck`、`test`、`build`
- BE検証: `./pnpm-local --dir portfolio-be run check`、`typecheck`、`test`、`build`
