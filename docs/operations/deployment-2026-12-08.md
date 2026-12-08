# 本番反映・読取確認（2026-12-08）

対象: [公開FE](https://pei-portflolio.harrier2070.workers.dev/) / [公開API](https://api-pei-portflolio.harrier2070.workers.dev/api/health) / D1 `portfolio-contacts`。

## 適用内容

- `0007_content_read.sql`、`0008_admin_auth.sql`、`0009_public_profile.sql`、`0010_seed_skills.sql`を本番D1へ適用。`0009`は提供済みの本人プロフィール、`0010`は提供されたスキル24件を再実行可能な形で登録する。
- PR #7のFE WorkerとBEの内部Worker・Gateway・日次Triggerをデプロイした。内部WorkerのバージョンIDは`eef88b42-b872-465b-8d14-fa38c17abf50`、Gatewayは`04dbeff1-e076-4253-bcd5-68bd1bff84c6`。
- `ADMIN_API_ENABLED=false`のままとし、管理者登録・管理API有効化は行っていない。ローカル専用サンプルSQLは本番へ適用していない。

## 確認結果

| 対象 | 結果 |
| --- | --- |
| APIヘルス | HTTP 200、`status: ok` |
| 制作実績 | 公開GET 1件。トップと詳細画面で三菱レンタカーの内容を確認 |
| プロフィール | 公開GET 1件。トップで紹介文・趣味・好きな食べ物を確認 |
| 経歴・職歴・資格 | 公開GET 3・6・8件。Aboutで経歴と資格の表示を確認 |
| スキル | 公開GETはFrontend 7・Backend 6・Infra 4・Other 7件。トップのカード開閉、経験年数・説明文の改行表示、Enterキー操作を確認。HTMLを開くとHTMLのみ182px、隣のCSSは閉じたまま76px。CSSを開くとHTMLは閉じ、CSSのみ159pxになった |
| 管理API | 無効設定のためGETは503 `UNAVAILABLE` |
| CORS | FEオリジンからの公開GETに許可Originを返す |

本番の問い合わせ送信は行っていない。表示の確認は公開GETとブラウザ画面で行い、個人情報を含む問い合わせ行は取得していない。スキル登録前は0件だったが、`0010`適用後に24件になった。アイコン24件の参照先はすべてHTTP 200を確認した。ブラウザでの開閉と横スクロールなしは1280px幅で確認した。320・375・768・1024・1440px幅の実画面確認は、使用したブラウザに画面幅変更機能がなく未実施。
