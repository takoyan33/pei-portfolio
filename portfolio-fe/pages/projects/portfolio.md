---

title: Pei Portfolio — 静的配信とAPIを分けたポートフォリオ
description: Void、Hono、D1で構築するポートフォリオの設計と実装。
---

<p class="eyebrow">PERSONAL PROJECT / 2026</p>

# Pei Portfolio

作品を伝えるページは軽く。問い合わせの処理は、必要なときだけ。

## 課題

作品紹介と技術記事を継続的に更新でき、問い合わせを受け付けられるサイトを用意する。常時稼働するサーバーを持たず、Cloudflareの無料枠を前提に運用する。

## アーキテクチャ

```text
Markdown / React
      │ ビルド
      ▼
Workers Static Assets ─── 閲覧者
                              │ POST /api/contact
                              ▼
                        Hono Worker
                              │ 入力検証 + Turnstile
                              ▼
                        Cloudflare D1
```

## この実装の範囲

- Void + Reactによるトップページ、作品紹介、技術記事の静的生成。
- React Islandによる問い合わせフォームと項目別の入力案内。
- Hono + ValibotによるJSON検証、Turnstile検証、D1への保存。
- FE・BEそれぞれの設定、テスト、独立した依存関係管理。

## 技術選定

**Void**で記事と作品をビルド時にHTMLへ変換し、操作が必要なフォームだけをIslandにする。**Hono**は問い合わせ処理に限定し、**D1 + Drizzle**で保存する。FEとBEは別オリジンで公開し、許可する送信元を明示する。

## 工夫した点

ブラウザでの入力確認だけでは不正なリクエストを防げないため、BEでも同じ制約を検証する。認証サービスやDBが利用できないときは成功を返さず、フォームの入力を保持して再試行を案内する。

## 運用上の制約

無料枠の超過時には問い合わせが失敗する可能性がある。作品ページは独立した静的アセットなので、APIの障害から閲覧を切り離せる。問い合わせはCloudflareダッシュボードで確認する。メール送信機能は含めていない。

## 検証・改善

入力不備、送信元不一致、Turnstileの失敗、保存失敗をテスト対象とする。公開後の速度や運用実績は、計測してから追記する。

[設計ノートを読む](/articles/static-and-api/) · [お問い合わせ](/contact/)
