-- 公開作品の画像を自サイトへ移し、既存情報から要点を整理する。

UPDATE portfolios SET tags = '["Vue.js", "Nuxt", "Pinia", "TypeScript", "Firestore", "Firebase Hosting"]', responsibilities = '["Todo管理画面の設計・実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_top1.png", "alt": "Easy To Doのトップ画面", "width": 2594, "height": 1446}', body = '## 使用技術

Vue.js、Nuxt、Pinia、TypeScript、Firestore、Firebase Hosting

## 担当範囲

Todo管理画面の設計・実装

## 設計判断

Firestoreのバッチ処理とPiniaで複数投稿と状態管理を実装。

## 成果

Todoの編集、カレンダー表示、テストを実装。

## 概要

Vue.jsとNuxtを学ぶために制作したTodoサイトです。データベースにはFirestoreを使用しています。公開ページではNuxt 4への更新も案内されています。

![Easy To Doのトップ画面](/images/portfolio/portfolio_top1.png)

![Easy To Doの概要画面](/images/portfolio/portfolio_about1.png)

## 機能

- ログイン・ログアウト
- Todoの登録・編集・削除、詳細表示、カレンダー表示
- プロフィール画面

![Todoの機能画面](/images/portfolio/portfolio_function1.png)

## 制作のポイント

- Firestoreのバッチ処理によるTodoの複数投稿
- Piniaによるダークモードとログイン状態の管理
- Testing Libraryの単体テストとPlaywrightのE2Eテスト

![Easy To Doの制作ポイント](/images/portfolio/portfolio_appeal1.png)

## 制作期間・使用技術

2ヶ月。Nuxt、Vue.js、Pinia、TypeScript、Firestore、Firebase Hosting。

## リンク

- [公開サイト](https://vuejs-app-front.web.app/)
- [GitHub](https://github.com/takoyan33/nuxt3-firestore-front)
' WHERE id = '1';

UPDATE portfolios SET tags = '["React", "Next.js", "TypeScript", "Firestore", "Tailwind CSS"]', responsibilities = '["考察記事サイトの画面・機能の実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_top2.png", "alt": "Manga Studyのトップ画面", "width": 2298, "height": 1374}', body = '## 使用技術

React、Next.js、TypeScript、Firestore、Tailwind CSS

## 担当範囲

考察記事サイトの画面・機能の実装

## 設計判断

カテゴリ別グラフとTailwind CSSによるUIを採用。

## 成果

記事投稿、いいね、コメント、グラフを実装。

## 概要

漫画の最終回やキャラクターについて、考察記事を投稿し議論できるサイトです。

![Manga Studyのトップ画面](/images/portfolio/portfolio_top2.png)

![Manga Studyの概要画面](/images/portfolio/portfolio_about2.png)

## 機能

- ログイン・ログアウト
- 考察記事の投稿・編集・削除、詳細表示
- プロフィール画面
- いいね・コメント

![考察記事の機能画面](/images/portfolio/portfolio_function2.png)

## 制作のポイント

- Tailwind CSSを用いたシンプルなUIとスライドショー
- カテゴリ別の投稿状況を確認できるグラフ
- Testing Libraryの単体テストとPlaywrightのE2Eテスト

![Manga Studyの制作ポイント](/images/portfolio/portfolio_appeal2.png)

## 制作期間・使用技術

3ヶ月。React、Next.js、TypeScript、Firestore、Firebase Hosting。

## リンク

- [公開サイト](https://manga-study-net.vercel.app/)
- [GitHub](https://github.com/takoyan33/manga-kousatu.net)
' WHERE id = '2';

UPDATE portfolios SET tags = '["React", "Next.js", "SCSS", "Ruby on Rails", "Neon", "Vercel", "Render"]', responsibilities = '["ポートフォリオの画面・API実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_top3.png", "alt": "To You Designのトップ画面", "width": 2936, "height": 1598}', body = '## 使用技術

React、Next.js、SCSS、Ruby on Rails、Neon、Vercel、Render

## 担当範囲

ポートフォリオの画面・API実装

## 設計判断

Next.jsのApp RouterとRuby on RailsのAPIを使用。

## 成果

経歴、制作実績、ブログ、認証を実装。

## 概要

経歴や経験を振り返るために、Next.jsとRuby on Railsで制作したポートフォリオサイトです。

![To You Designのトップ画面](/images/portfolio/portfolio_top3.png)

![To You Designの概要画面](/images/portfolio/portfolio_about3.png)

## 機能

- 経歴・職歴の紹介
- 制作実績とブログの表示
- 認証機能

![To You Designの機能画面](/images/portfolio/portfolio_function3.png)

## 制作のポイント

- 画面仕様とCSS設計を整理し、レスポンシブ表示を実装
- App RouterとServer Componentを使用
- Ruby on RailsのAPIとNeon、Renderを使用
- Google AnalyticsとClarityを導入

![To You Designの制作ポイント](/images/portfolio/portfolio_appeal3.png)

## 制作期間・使用技術

公開ページでは制作期間を1年と記載。React、Next.js、SCSS、Ruby on Rails、Neon、Vercel、Renderを使用。

## リンク

- [公開サイト](https://to-you-design.vercel.app/)
- [フロントエンドのGitHub](https://github.com/takoyan33/nextjs-portfolio)
- [バックエンドのGitHub](https://github.com/takoyan33/next-portfolio-backend-posgre)
' WHERE id = '3';

UPDATE portfolios SET tags = '["React", "Ruby on Rails", "Vercel", "Render"]', responsibilities = '["サークル管理画面・API実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_7.png", "alt": "サークル管理Appのトップ画面", "width": 1770, "height": 665}', body = '## 使用技術

React、Ruby on Rails、Vercel、Render

## 担当範囲

サークル管理画面・API実装

## 設計判断

RailsのAPIモードとReactを分離。

## 成果

メンバー管理とニュース機能を実装。

## 概要

サークルのメンバー情報を管理するアプリです。

![サークル管理Appのトップ画面](/images/portfolio/portfolio_7.png)

## 機能

- ログイン・ログアウト
- メンバーの追加・編集・削除
- ニュース機能

![サークル管理Appの画面](/images/portfolio/portfolio_about7.png)

## 制作のポイント

RailsをAPIモードで使用し、Reactのフロントエンドと分離しました。

## 制作期間・使用技術

1ヶ月。React、Ruby on Rails、Vercel、Render。

## リンク

- [公開サイト](https://rails-react-app-front.vercel.app/)
- [フロントエンドのGitHub](https://github.com/takoyan33/rails-react-app-front)
- [バックエンドのGitHub](https://github.com/takoyan33/rails-react-app-backend)
' WHERE id = '4';

UPDATE portfolios SET tags = '["HTML", "CSS", "JavaScript", "WordPress"]', responsibilities = '["ヒアリング、設計、デザイン、実装、納品"]', thumbnail = '{"src": "/images/portfolio/portfolio_9.png", "alt": "セルフ・ヒーリング実践研究会サイトのトップ画面", "width": 2278, "height": 1416}', body = '## 使用技術

HTML、CSS、JavaScript、WordPress

## 担当範囲

ヒアリング、設計、デザイン、実装、納品

## 設計判断

WordPressのカスタム投稿タイプでブログを構成。

## 成果

約20ページのサイトを制作。

## 概要

ホームページ制作案件として受注し、ヒアリングから設計、デザイン、実装、納品まで担当しました。制作したページは約20ページです。

![サイトのトップ画面](/images/portfolio/portfolio_9.png)

![サイトの概要画面](/images/portfolio/portfolio_about5.png)

## ページ構成

研究会の紹介、ニュース、お問い合わせなどのページを制作しました。

![サイトのページ構成](/images/portfolio/portfolio_appeal5.png)

## 制作のポイント

WordPressのカスタム投稿タイプを使い、複数のブログ機能を構築しました。

## 制作期間・使用技術

3ヶ月。HTML、CSS、JavaScript、WordPress。

## リンク

- [公開サイト](https://self-healing.co.jp/)
' WHERE id = '5';

UPDATE portfolios SET tags = '["HTML", "CSS", "JavaScript", "WordPress"]', responsibilities = '["チームで下層ページのコーディング"]', thumbnail = '{"src": "/images/portfolio/portfolio_1.png", "alt": "三菱レンタカー下層ページの画面", "width": 1259, "height": 651}', body = '## 使用技術

HTML、CSS、JavaScript、WordPress

## 担当範囲

チームで下層ページのコーディング

## 設計判断

GitHubで変更を共有し、HTML・CSS・JavaScriptで実装。

## 成果

複数の下層ページを実装。

# 三菱レンタカー下層ページコーディング

## 概要

コーディング案件として企業様から依頼を受け、三菱レンタカー公式サイトの下層ページ実装に関わりました。

## 制作物

![三菱レンタカー下層ページ](/images/portfolio/portfolio_1.png)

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

![制作背景](/images/portfolio/portfolio_about6.png)

### 機能・画面

![機能・画面](/images/portfolio/portfolio_function6.png)

### 制作のポイント

![制作のポイント](/images/portfolio/portfolio_appeal6.png)

## 制作期間

2ヶ月

## 公開サイト

[三菱レンタカー公式サイト](https://www.mmc-dia-finance.com/rental/)
' WHERE id = '6';

UPDATE portfolios SET tags = '["Next.js", "TypeScript", "Prisma", "Neon", "Clerk", "Biome", "shadcn/ui", "Vercel"]', responsibilities = '["サイトの画面・認証・記事管理の実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_10.png", "alt": "Next + Prismaのトップ画面", "width": 640, "height": 353}', body = '## 使用技術

Next.js、TypeScript、Prisma、Neon、Clerk、Biome、shadcn/ui、Vercel

## 担当範囲

サイトの画面・認証・記事管理の実装

## 設計判断

PrismaでNeonのPostgreSQLを操作し、Clerkで認証。

## 成果

記事管理とダークモード切り替えを実装。

## 概要

Next.jsをフロントエンドに、PrismaとNeonのPostgreSQLをデータの取得・更新に使ったサイトです。

![Next + Prismaのトップ画面](/images/portfolio/portfolio_10.png)

![サイトの概要画面](/images/portfolio/portfolio_appeal10.png)

## 機能一覧

- 個人・組織でのログインとログアウト
- 記事の投稿・編集・削除
- ダークモードの切り替え

![機能一覧の画面](/images/portfolio/portfolio_about10.png)

## 制作のポイント

- NeonのPostgreSQLに対するデータの取得・更新にPrismaを使用
- Next.js 15を使用
- Clerkを利用して認証機能を実装

![制作のポイントを示す画面](/images/portfolio/portfolio_function10.png)

## 制作期間

2ヶ月

## 使用技術

- フロントエンド: Next.js、TypeScript、shadcn/ui、Clerk、Biome
- バックエンド: Prisma、Neon
- インフラ: Vercel

## リンク

- [公開サイト](https://nextjs--prisma--todo.vercel.app/)
- [GitHub](https://github.com/takoyan33/nextjs-hono)
' WHERE id = '7';

UPDATE portfolios SET tags = '["Hono", "Bun", "Cloudflare Workers", "D1"]', responsibilities = '["EC向けREST APIの実装"]', thumbnail = '{"src": "/images/portfolio/portfolio_top8.png", "alt": "ECサイトのAPIの紹介画面", "width": 387, "height": 299}', body = '## 使用技術

Hono、Bun、Cloudflare Workers、D1

## 担当範囲

EC向けREST APIの実装

## 設計判断

HonoとBunを使い、WorkersからD1へ接続。

## 成果

商品取得、カート、注文、認証のAPIを実装。

## 概要

小規模ECサイト向けのREST APIをHonoとBunで実装し、Cloudflare WorkersとD1にデプロイしています。

![ECサイトのAPIの紹介画面](/images/portfolio/portfolio_top8.png)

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
' WHERE id = '8';
