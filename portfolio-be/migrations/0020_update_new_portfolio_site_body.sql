-- 制作実績「新ポートフォリオサイト」の本文を拡充し、サムネイル寸法を実画像に合わせる。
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

制作実績、プロフィール、Zennの記事、スキル、お問い合わせの画面を公開しました。
公開スキルは4分類24件を登録し、カードの開閉で経験年数と説明を表示します。mainへのマージでCIからCloudflareへの自動デプロイまで行える運用にしました。

![新ポートフォリオサイトのトップページ](/images/portfolio/new-portfolio.svg)

## 公開サイト

[新ポートフォリオサイト](https://pei-portflolio.harrier2070.workers.dev/)
',
    thumbnail = '{"src":"/images/portfolio/new-portfolio.svg","alt":"新ポートフォリオサイトのトップページ","width":1920,"height":1038}'
WHERE id = '9';
