# portfolio-be

Honoで問い合わせを受け付け、Turnstile確認後にDrizzle経由でD1へ保存。受信一覧APIとメール送信はありません。依存導入・型チェック・単体テスト・ビルド確認済みです。起動手順は親READMEを参照。

## API契約

GET /api/health → 200 { "status": "ok" }

POST /api/contact: Content-Type=application/json、Origin=FE_ORIGIN。

| 項目           | 制約                                                            |
| -------------- | --------------------------------------------------------------- |
| name           | trim後1〜80文字                                                 |
| email          | trim後、有効なメール形式・254文字以内                           |
| message        | trim後10〜5000文字                                              |
| turnstileToken | 1〜2048文字、Siteverify成功、本番hostname・action=contactと一致 |

成功: 201 { "message": "お問い合わせを受け付けました。" }

失敗: { "error": "表示用メッセージ" }。400=入力/トークン不正、403=送信元不一致、413=24KB超過、415=JSON以外、503=認証/保存サービス利用不可。

CORSとOrigin確認は認証ではありません。公式テストSecretのhostname/action例外はlocalhost設定時のみ。個人情報とトークンはログへ出力しません。

D1_DATABASE_ID未設定時はローカル用ダミーID。developmentではhttp://localhost:5173を許可します。

## 本番公開（手動）

```sh
pnpm exec cf auth login
pnpm exec cf d1 create --name portfolio-contacts
export D1_DATABASE_ID='実際のDB ID'
pnpm exec cf deploy --dry-run
pnpm exec cf d1 migrations apply "$D1_DATABASE_ID" --dir ./migrations
# Git対象外の.env.secrets.productionに本番TURNSTILE_SECRET_KEYを記載
pnpm exec cf deploy --secrets-file .env.secrets.production
```

受信はCloudflareダッシュボードのD1で確認。アクセス権と個人情報の保存期間は公開時に決めてください。
