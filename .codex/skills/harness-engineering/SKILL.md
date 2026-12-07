---
name: harness-engineering
description: Codexで機能開発を行うときに、要件・仕様・検証・レビュー・安全境界をハーネスとして運用する。
metadata:
  short-description: 要件から検証可能なPRまでを管理する開発ハーネス
---

# Harness engineering

利用するエージェント: Codex

このSkillは、実装依頼を「動くコード」だけで終わらせず、要件カード、仕様書、テスト、CI、PRレビューまで追跡可能にする。通常の機能追加・修正ではこのSkillを入口として使い、既存の詳細な実装手順は [portfolio-workflow](../portfolio-workflow/SKILL.md) を参照する。

## 手順

1. `.codex/templates/requirement-card.md` で目的、対象、制約、完了条件、停止条件を整理する。
2. 関連する画面仕様書・設計書・API契約を確認し、実装前に更新する。
3. FE/BEの責務を守って実装する。共通値は定数から参照する。
4. 振る舞い、エラー、空状態、アクセシビリティをテストする。テストケース名は日本語にする。
5. check、typecheck、test、buildを実行し、結果を `.codex/templates/pr-description.md` に記録する。
6. 日本語コミットで `codex/` ブランチへpushし、既存PRを更新する。

## 停止する条件

- 本番DB、Cloudflare、外部サービスへの書き込みが明示依頼されていない。
- 破壊的操作や不可逆migrationの対象・復旧方法が不明である。
- 仕様書、API契約、ユーザー要件に矛盾がある。
- テスト失敗の原因を特定できないまま再試行を続ける必要がある。

## 参照

- 詳細フロー: [docs/development-flow.md](../../../docs/development-flow.md)
- 安全境界: [rules/harness-engineering.md](../../rules/harness-engineering.md)
- 評価チェックリスト: [references/evaluation-checklist.md](references/evaluation-checklist.md)
