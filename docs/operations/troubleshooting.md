# トラブルシューティング

症状から原因と対処を引くための索引です。詳細手順は各参照先にあります。ここに書いていない障害は、まず公開サイトとAPIの状態を分けて確認してください。

## まず確認すること

1. 公開サイトが表示されるか（トップ、制作実績詳細、お問い合わせ）
2. APIの生存確認：`GET https://api-pei-portflolio.harrier2070.workers.dev/api/health`
   - ただしhealthはGatewayの生存確認のみで、内部WorkerやD1の健全性は含みません
3. 公開データの確認：`GET /api/v1/portfolios/9`、`/api/v1/skills`、`/api/v1/profiles/pei`
4. 直近のマージとデプロイの成否（GitHub Actions）

## 症状別

| 症状 | まず確認すること | 原因の候補 | 対処・参照先 |
| --- | --- | --- | --- |
| APIは新しいのに画面が旧データ | 公開APIの値と画面表示の差 | FEはビルド時に公開APIを取得して焼き込むため、migration適用だけでは表示が切り替わらない | migration適用後にFEを再デプロイする。[デプロイ手順](deploy.md) |
| 画面もAPIも旧データ | migrationの適用状態 | 自動デプロイではD1 migrationが適用されない | 本番D1へmigrationを適用する（`--local`を付けない）。[デプロイ手順](deploy.md) |
| healthは200だが公開GETが失敗 | `/api/v1/skills` 等の応答 | 内部WorkerまたはD1側の障害 | Cloudflareダッシュボードで内部Workerのログを確認。[Cloudflare構成](cloudflare.md)、[耐障害性](cloudflare-network-resilience-plan.md) |
| 管理APIが503「管理APIは準備中です。」 | `ADMIN_API_ENABLED` の設定 | 本番で管理APIが無効化されている | 有効化する場合は設定変更と管理者作成が必要。[API v1設計](../backend/api-v1-design.md) |
| 問い合わせでTurnstileが表示されない／失敗する | ブラウザのコンソール、CSP | Turnstileの読み込み失敗、Site Key未設定、hostname不一致 | FEの環境変数とCSP許可を確認。[環境変数・Secret一覧](configuration.md) |
| ローカルでCORSエラー | アクセス元URL | `127.0.0.1` と `localhost` の取り違え。CORSはFEオリジン単一許可 | 開発時は `http://localhost:5173` で開く |
| migrationを適用したのに本番が変わらない | 実行コマンド | `--local` を付けるとローカルD1が対象になる | `--local`なしで再実行し、公開APIで確認する |
| Zenn鮮度CIが警告／失敗 | 最終同期日時 | 同期から14日超で警告、45日超でCI失敗 | `sync:zenn` を実行してコミットする。[コンテンツ開発手順](../frontend/content-development.md) |
| Securityワークフローが失敗したがデプロイされた | 失敗したジョブ | 脆弱性検知はデプロイを止めない設計 | 検知内容を確認して別途対応する。[脆弱性検知CI](../development/security-ci.md) |
| FEとBEの版がずれている | 直近のデプロイ順序 | 片方だけデプロイ失敗、またはmigration未適用 | Actionsの結果を確認し、失敗側を再デプロイする |
| 画像が表示されない | 画像URLのステータス | WebP派生の生成漏れ、対応表JSONの不整合 | ビルドログと `public/images` 配下を確認。[コンテンツ開発手順](../frontend/content-development.md) |
| 旧URLが404になる | リダイレクト設定 | `_redirects` の対象外パス | 正規URLは `/portfolio/<id>/`。旧重複ルートは301設定済み |

## 本番障害時の初動

1. 影響範囲を分ける：サイト全体か、APIだけか、特定ページだけか
2. 直近のマージ内容とデプロイ結果を確認する
3. 切り戻しが必要なら、revert PRを作成してマージする（自動デプロイが走る）
4. D1のデータが壊れた疑いがある場合は、書き込みを止めてから[耐障害性](cloudflare-network-resilience-plan.md)の復旧方針を確認する。Time Travel復旧の具体手順は未文書化のため、実行前に必ず確認すること

## 問い合わせ受付を止めたいとき

`CONTACT_ENABLED` を無効にしてBEを再デプロイします。設定の置き場所は[環境変数・Secret一覧](configuration.md)を参照してください。
