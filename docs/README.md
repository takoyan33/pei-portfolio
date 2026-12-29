# ドキュメント案内

| 分類 | 内容 |
| --- | --- |
| [architecture](architecture/technology-decisions.md) | 技術選定と構成上の判断 |
| [backend](backend/api-v1-design.md) | D1保存を前提としたHonoコンテンツAPI v1の設計案、[ディレクトリ構造](backend/directory-structure.md)、[DB設計](backend/db-design.md) |
| [design](design/design-concept.md) | デザインコンセプトと[デザインハーネス](design/design-harness.md) |
| [development](development/development-flow.md) | 要件からPRまでの開発フロー、[PRの脆弱性検知](development/security-ci.md)、[Storybook](development/storybook.md) |
| [frontend](frontend/設計書/home.md) | 画面仕様書・設計書・コンテンツ開発手順、[ディレクトリ構造](frontend/directory-structure.md) |
| [operations](operations/cloudflare.md) | Cloudflare構成・耐障害性・ログ・[本番反映記録](operations/deployment-2026-12-08.md)、[本番表示速度比較](operations/speed-comparison-2026-12-29.md) |
| [運用手順](operations/deploy.md) | [デプロイ手順](operations/deploy.md)、[コンテンツ更新・運用手順](operations/content-operations.md)、[トラブルシューティング](operations/troubleshooting.md)、[環境変数・Secret一覧](operations/configuration.md) |

画面別の詳細は `frontend/画面仕様書/` と `frontend/設計書/` を参照してください。Codexの実行ルールは [`.codex`](../.codex/README.md) にあります。
