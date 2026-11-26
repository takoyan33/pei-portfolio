# portfolio-fe

Void + Reactの静的ポートフォリオ。Tailwind CSS 4、Markdown、React Hook Form + Valibot、Turnstileを使用。UI部品はsrc/components/uiで管理します。依存導入・型チェック・単体テスト・ビルド確認済みです。起動手順は親READMEを参照。

| 環境変数                | 用途                                    |
| ----------------------- | --------------------------------------- |
| VITE_API_BASE_URL       | APIオリジン、末尾スラッシュなし         |
| VITE_TURNSTILE_SITE_KEY | 公開可能なSite Key                      |
| VITE_GITHUB_URL         | GitHubプロフィールURL、未設定では非表示 |

VITE_*は公開されるためSecret Keyを含めないでください。本番値をビルドのシェル環境へ設定してから `pnpm exec void deploy --platform cloudflare` で公開します。

想定URL: https://pei-portflolio.harrier2070.workers.dev

出力先: dist/client。本文はAPIを呼ばずに表示、フォームのみBEへ送信します。システム配色に従うダークモード、モバイルレイアウト、スキップリンク、項目別エラー、送信結果読み上げのソースを実装しています。
