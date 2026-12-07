---
name: design-harness
description: pei-portfolioのUIやデザインを変更するとき、画面仕様・デザイントークン・実画面を照合して品質を確認する。
metadata:
  short-description: UI変更の設計と表示確認
---

# Design harness

利用するエージェント: Codex

UI変更の依頼で使う。まず [デザインコンセプト](../../../docs/design/design-concept.md) と対象画面の仕様書を読み、[評価基準](../../../docs/design/design-harness.md) に沿って作業する。一般的な実装・PRの流れは [portfolio-workflow](../portfolio-workflow/SKILL.md) に従う。

1. 変更目的、画面、状態、画面幅を特定し、仕様書に反映する。
2. 既存のCSSトークン、共通レイアウト、部品を確認して実装する。繰り返す色・余白・文字サイズは定数から参照する。
3. 実装後は320px、375px、768px、1024px、1440px程度の複数のブラウザ幅で実画面を確認し、文字の重なり・はみ出し・意図しない横スクロールを修正する。主要な状態とキーボード操作を試し、必要な場合は同条件の変更前後を比較する。
4. 崩れや操作不能を修正し、check・typecheck・関連テスト・buildを実行する。
5. PRに確認条件、結果、確認できなかった範囲を記録する。

チェック項目は [references/review-checklist.md](references/review-checklist.md) を参照する。実画面の確認環境がない場合は、その事実を報告し、スクリーンショットの目視確認を実施済みと記載しない。
