INSERT INTO portfolios (
  id, title, date, summary, tags, responsibilities, thumbnail, format, body, published
) VALUES (
  '7',
  'Next + Prisma',
  '2025-01-11',
  'Next.js、Prisma、Neonを使ったサイト。認証、記事の管理、ダークモード切り替えを実装しました。',
  '["Next.js","Prisma","Neon"]',
  '[]',
  '{"src":"https://to-you-design.vercel.app/images/portfolio/portfolio_10.png","alt":"Next + Prismaのトップ画面","width":640,"height":353}',
  'markdown',
  '## 概要

Next.jsをフロントエンドに、PrismaとNeonのPostgreSQLをデータの取得・更新に使ったサイトです。

![Next + Prismaのトップ画面](https://to-you-design.vercel.app/images/portfolio/portfolio_10.png)

![サイトの概要画面](https://to-you-design.vercel.app/images/portfolio/portfolio_appeal10.png)

## 機能一覧

- 個人・組織でのログインとログアウト
- 記事の投稿・編集・削除
- ダークモードの切り替え

![機能一覧の画面](https://to-you-design.vercel.app/images/portfolio/portfolio_about10.png)

## 制作のポイント

- NeonのPostgreSQLに対するデータの取得・更新にPrismaを使用
- Next.js 15を使用
- Clerkを利用して認証機能を実装

![制作のポイントを示す画面](https://to-you-design.vercel.app/images/portfolio/portfolio_function10.png)

## 制作期間

2ヶ月

## 使用技術

- フロントエンド: Next.js、TypeScript、shadcn/ui、Clerk、Biome
- バックエンド: Prisma、Neon
- インフラ: Vercel

## リンク

- [公開サイト](https://nextjs--prisma--todo.vercel.app/)
- [GitHub](https://github.com/takoyan33/nextjs-hono)
',
  1
)
ON CONFLICT(id) DO UPDATE SET
  title = excluded.title,
  date = excluded.date,
  summary = excluded.summary,
  tags = excluded.tags,
  responsibilities = excluded.responsibilities,
  thumbnail = excluded.thumbnail,
  format = excluded.format,
  body = excluded.body,
  published = excluded.published;
