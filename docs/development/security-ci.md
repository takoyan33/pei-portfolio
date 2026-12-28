# 脆弱性検知（PR・push・定期実行）

## 要件と適用範囲

- 目的: PRでFE・BEの依存関係に既知の高・重大脆弱性がないことを確認し、TypeScript/JavaScriptのコード上の脆弱性を検出する。
- 対象: `portfolio-fe/` と `portfolio-be/` の各lockfile、およびリポジトリ内のJavaScript/TypeScript。
- 完了条件: PRと`main`へのpush、および週1回（月曜09:00 JST、`schedule`）の定期実行で検査が起動し、依存関係に高・重大脆弱性があればジョブが失敗する。pushがなくても新規に公開された脆弱性に気づける。CodeQLの結果はGitHubのコードスキャンに表示する。
- 停止条件: 検出を隠す設定や、監査できないまま成功扱いにする設定を追加しない。外部サービスの認証情報は使わない。

## 構成

```mermaid
flowchart LR
  PR[PR / mainへのpush / 週次schedule] --> A[FE依存関係監査]
  PR --> B[BE依存関係監査]
  PR --> C[CodeQL: JavaScript/TypeScript]
  A --> R[PRチェック]
  B --> R
  C --> S[GitHubコードスキャン]
```

`.github/workflows/security.yml`で、FEとBEを別ジョブにして`pnpm audit --audit-level high`を実行する。開発用依存も対象とし、監査APIへの接続失敗を含め、コマンドが失敗すればジョブを失敗させる。lockfileを固定してインストールし、実際に使う解決版を検査する。

CodeQLはGitHubのJavaScript/TypeScript解析を実行し、`security-extended`クエリを使う。解析結果はGitHubの「Security → Code scanning」に送る。検出結果を理由にPRを自動で失敗させる設定はGitHub側のルールに依存するため、レビュー時にもアラートを確認する。既存のGitGuardianチェックは秘密情報の検出として引き続き利用する。

## 検出時の対応

1. `pnpm audit`のパッケージ名、経路、修正版、アドバイザリを確認する。FE/BEのlockfileをそれぞれ更新し、監査を再実行する。
2. CodeQLのアラートは該当コードと入力経路を調べ、修正して再解析する。誤検出はGitHub上で根拠を記録して処理する。
3. マージ前にFE/BEの監査ジョブ、CodeQLジョブ、通常のCI、GitGuardianの結果を確認する。ブランチ保護で必須チェックに設定する場合は、これらのチェック名を指定する。

## ローカル確認

```sh
./pnpm-local --dir portfolio-fe audit --audit-level high
./pnpm-local --dir portfolio-be audit --audit-level high
```

依存関係の監査は公開アドバイザリ情報を使うためネット接続が必要。CodeQLの実行結果はPRのActionsとSecurityのコードスキャンで確認する。
