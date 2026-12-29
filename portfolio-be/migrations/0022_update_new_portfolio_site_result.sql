-- 制作実績「新ポートフォリオサイト」の成果を、旧ポートフォリオとの本番速度比較を踏まえて更新する。
UPDATE portfolios
SET body = '## 使用技術

Void、React、TypeScript、Hono、Cloudflare Workers、D1
問い合わせのボット対策にTurnstile、画面確認にMSW、テストにVitest、CI／自動デプロイにGitHub Actionsを使用しています。

## 担当範囲

画面とAPIの設計、実装、Cloudflareへの公開と運用。
要件整理から画面・API・DB設計、実装、テスト、公開後の運用ドキュメント整備と脆弱性対応までを担当しました。

## 設計判断

Voidで静的ページを生成し、操作が必要な箇所にReactを使用。HonoのAPIからD1の公開データを取得する構成にしました。
公開GatewayにはDB Bindingを持たせず、公開URLのない内部Worker経由でD1に接続することで権限を分離しました。問い合わせは保存完了後に成功を返し、再送時の二重保存を防いでいます。

## 成果

制作実績、プロフィール、Zennの記事、スキル27件、お問い合わせを公開しました。
旧ポートフォリオと比べ、トップページのLCPはPCで30.8%、SPで58.9%改善しました。
全16ページでもLCPはPCで5.3%、SPで7.8%速くなり、表示開始までの速さが向上しました。
TTFBは全ページで約43〜44%短縮し、転送量も38.6%削減しました。
セキュリティヘッダー、コントラスト、タップ領域など、安全性と使いやすさも改善しました。
mainへのマージでCIからCloudflareへ自動デプロイできる運用にしました。

![新ポートフォリオサイトのトップページ](/images/portfolio/new-portfolio.svg)

## 公開サイト

[新ポートフォリオサイト](https://pei-portflolio.harrier2070.workers.dev/)
'
WHERE id = '9';
