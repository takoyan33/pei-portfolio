INSERT INTO portfolios (
  id, title, date, summary, tags, responsibilities, thumbnail, format, body, published
) VALUES (
  '8',
  'ECサイトのAPI',
  '2026-08-08',
  'HonoとBunを使った小規模ECサイト向けREST API。Cloudflare WorkersとD1で運用しています。',
  '["Hono","Bun","Cloudflare"]',
  '[]',
  '{"src":"https://to-you-design.vercel.app/images/portfolio/portfolio_top8.png","alt":"ECサイトのAPIの紹介画面","width":387,"height":299}',
  'markdown',
  '## 概要

小規模ECサイト向けのREST APIをHonoとBunで実装し、Cloudflare WorkersとD1にデプロイしています。

![ECサイトのAPIの紹介画面](https://to-you-design.vercel.app/images/portfolio/portfolio_top8.png)

## 掲載されている機能

公開ページでは、GET系のAPIを中心に次の機能を紹介しています。

- ユーザー登録・ログイン
- 商品取得
- 注文作成
- カート作成

## 制作のポイント

- Honoによる軽量なAPIサーバー構成
- Bunを前提とした起動・テスト環境
- Cloudflare WorkersのD1バインディングを通じたSQL実行

## 制作期間・使用技術

2ヶ月。Hono、Bun、Cloudflare Workers、D1。

## リンク

- [公開API](https://my-hono-api.harrier2070.workers.dev/)
- [バックエンドのGitHub](https://github.com/takoyan33/bunhono-back)
',
  1
)
ON CONFLICT(id) DO NOTHING;
