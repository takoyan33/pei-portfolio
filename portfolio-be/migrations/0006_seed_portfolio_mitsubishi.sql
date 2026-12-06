INSERT INTO portfolios (
  id, title, date, summary, tags, responsibilities, thumbnail, format, body, published
) VALUES (
  '6',
  '三菱レンタカー下層ページコーディング',
  '2021-09-01',
  '三菱レンタカー公式サイトの下層ページをチームでコーディングしました。',
  '["html","CSS"]',
  '["下層ページのコーディング実装"]',
  '{"src":"https://to-you-design.vercel.app/images/portfolio/portfolio_1.png","alt":"三菱レンタカー下層ページの画面","width":1259,"height":651}',
  'markdown',
  '# 三菱レンタカー下層ページコーディング

## 概要

コーディング案件として企業様から依頼を受け、三菱レンタカー公式サイトの下層ページ実装に関わりました。

## 制作物

![三菱レンタカー下層ページ](https://to-you-design.vercel.app/images/portfolio/portfolio_1.png)

三菱レンタカーの公式サイトで、レンタカーの予約、車種、料金などを確認できるページです。

## 担当したこと

- チーム開発でGitHubを利用
- HTML / CSS / JavaScriptを使った下層ページのコーディング
- 複数ページの実装と表示調整

## 使用技術

- HTML
- CSS
- JavaScript
- WordPress

## 実装画面

### 制作背景

![制作背景](https://to-you-design.vercel.app/images/portfolio/portfolio_about6.png)

### 機能・画面

![機能・画面](https://to-you-design.vercel.app/images/portfolio/portfolio_function6.png)

### 制作のポイント

![制作のポイント](https://to-you-design.vercel.app/images/portfolio/portfolio_appeal6.png)

## 制作期間

2ヶ月

## 公開サイト

[三菱レンタカー公式サイト](https://www.mmc-dia-finance.com/rental/)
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
