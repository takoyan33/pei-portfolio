# ハーネスエンジニアリング開発フロー

更新日: 2026-12-07

このプロジェクトでは、Codexが実装を進めるだけでなく、要件・設計・検証・レビューをハーネス（実行条件、評価基準、停止条件）としてコードの周辺に置きます。目的は、変更を速く作ることと、意図しない変更を早く止めることを両立することです。

## 1. 基本方針

- 利用するエージェントはCodexとする。
- 要件、画面仕様書・設計書、実装、テスト、PRを同じ変更単位で追跡する。
- 曖昧な要件を実装で補完せず、判断できない点は質問または仮定として記録する。
- 本番データ、Cloudflare、外部サービスへの書き込みは、明示的な依頼があるまで実行しない。
- すべての作業に「完了条件」と「停止条件」を置く。
- テストは実装の存在ではなく、ユーザーが確認できる振る舞いを検証する。

## 2. 全体フロー

```mermaid
flowchart LR
  A[依頼] --> B[要件カード]
  B --> C{不明点・危険な変更?}
  C -- あり --> D[質問/仮定/停止]
  C -- なし --> E[仕様書更新]
  E --> F[実装]
  F --> G[テスト・静的解析・ビルド]
  G --> H{評価基準を満たす?}
  H -- いいえ --> I[原因分析と修正]
  I --> G
  H -- はい --> J[PR作成・レビュー]
  J --> K{承認・CI成功?}
  K -- いいえ --> I
  K -- はい --> L[ユーザー依頼時のみ公開]
```

## 3. 工程ごとの成果物

### 3.1 要件洗い出し

作業開始時に、`.codex/templates/requirement-card.md` をコピーして次を記録します。

- 目的とユーザー価値
- 対象（FE、BE、DB、Cloudflare、ドキュメント）
- 入力・出力・データソース
- 制約（費用、互換性、公開範囲、既存API）
- 完了条件（画面、API、テスト、ドキュメント）
- 停止条件（本番書き込み、認証情報不足、仕様の矛盾）

### 3.2 仕様書更新

実装前に対象の設計書を更新します。画面なら `docs/frontend/画面仕様書/` と `docs/frontend/設計書/`、APIならBEのAPI仕様・DB設計を対象にします。

仕様書には最低限、状態（初期、ローディング、空、エラー、完了）、操作、アクセシビリティ、レスポンシブ、データフローを含めます。図が必要な場合はMermaidを使い、実装と仕様の差分をPRで説明します。

### 3.3 実装

- FEは `portfolio-fe/`、BEは `portfolio-be/` に分け、責務を越える変更をしない。
- 既存のAPI契約、MSW、CSSカスタムプロパティ、共通コンポーネントを優先する。
- 同じ色・余白・文字サイズは定数から参照する。1箇所だけの装飾色や外部仕様色は理由を残して直書きできる。
- UI操作を追加したら、キーボード操作と初期/操作後状態を実装する。
- 本番DBの変更は再実行可能なmigrationにし、直接編集しない。

### 3.4 検証

変更範囲に応じて、次を実行します。

```bash
# FE
./pnpm-local --dir portfolio-fe run check
./pnpm-local --dir portfolio-fe run typecheck
./pnpm-local --dir portfolio-fe test -- --run
./pnpm-local --dir portfolio-fe run build

# BE
./pnpm-local --dir portfolio-be run check
./pnpm-local --dir portfolio-be run typecheck
./pnpm-local --dir portfolio-be test -- --run
./pnpm-local --dir portfolio-be run build
```

テストケース名は日本語、コミットメッセージも日本語で記載します。警告を許容する場合は、PR本文に件数と内容を残します。

### 3.5 PRレビュー

`.codex/templates/pr-description.md` を使い、変更、仕様書、検証結果、本番反映の有無、既知の警告、レビュー観点を記載します。既存の未マージPRがあれば同じブランチを更新し、重複PRを作りません。

## 4. ハーネス（守るべき境界）

| ハーネス | 目的 | 破った場合の対応 |
| --- | --- | --- |
| 要件カード | 変更範囲を固定する | 実装を止めて要件を更新 |
| 仕様書 | 意図と振る舞いを共有する | 実装前に仕様を修正 |
| テスト | 回帰を検知する | 原因を特定して修正 |
| check/typecheck/build | 構文・型・成果物を確認する | PRを作らない |
| CI | PRごとの最低品質を揃える | マージを止める |
| 本番境界 | 不可逆な変更を防ぐ | ユーザー確認まで停止 |
| PRテンプレート | レビュー可能性を揃える | 情報を補完してから提出 |

## 5. 停止条件とエスカレーション

次の場合は推測で進めず、作業を止めて状況を報告します。

- 本番D1、Cloudflare、外部サービスへの書き込みが必要だが明示依頼がない
- 破壊的操作（削除、上書き、migrationの不可逆変更）が必要
- 仕様書と既存APIの契約が矛盾している
- 認証情報、対象環境、対象ブランチを特定できない
- テストが再現性なく失敗し、原因が特定できない

報告時は「確認できた事実」「推測」「必要な判断」「安全な選択肢」を分けます。

## 6. 参照ファイル

- Codexの入口: [`.codex/README.md`](../.codex/README.md)
- プロジェクトルール: [`.codex/rules/portfolio.md`](../.codex/rules/portfolio.md)
- ハーネスルール: [`.codex/rules/harness-engineering.md`](../.codex/rules/harness-engineering.md)
- 作業Skill: [`.codex/skills/harness-engineering/SKILL.md`](../.codex/skills/harness-engineering/SKILL.md)
- 要件カード: [`.codex/templates/requirement-card.md`](../.codex/templates/requirement-card.md)
- PRテンプレート: [`.codex/templates/pr-description.md`](../.codex/templates/pr-description.md)
