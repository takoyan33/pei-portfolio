// プライバシーポリシー（静的文面）。問い合わせ情報の保存期間や外部サービスの
// 扱いを変えたら、実装と合わせてこの文面も見直すこと。
export default function PrivacyPolicy() {
  return (
    <section className="shell section collection-page privacy-policy-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">プライバシーポリシー</span>
      </nav>
      <p className="eyebrow">このサイトについて</p>
      <h1>プライバシーポリシー</h1>
      <div className="privacy-policy-content">
        <p>
          このサイトでは、お問い合わせへの対応と安全な運営のため、以下の情報を取り扱います。
        </p>
        <section>
          <h2>取得する情報</h2>
          <p>
            お問い合わせ時に入力されたお名前、メールアドレス、お問い合わせ内容を取得します。
          </p>
        </section>
        <section>
          <h2>利用目的</h2>
          <p>
            取得した情報は、お問い合わせへの回答、必要な連絡、不正な送信の防止に利用します。
          </p>
        </section>
        <section>
          <h2>保存と管理</h2>
          <p>
            お問い合わせ内容はCloudflare
            D1に保存します。保存期限は受付日から1年とし、期限を過ぎた情報は日次処理で削除します。対応に不要になった情報や削除のご相談を受けた情報は、期限前でも確認のうえ削除します。Turnstileの認証トークンは保存しません。
          </p>
        </section>
        <section>
          <h2>外部サービス</h2>
          <p>
            サイトの配信とAPI処理にCloudflare
            Workersを使用しています。お問い合わせフォームでは、不正送信対策としてCloudflare
            Turnstileを使用します。詳細は
            <a
              href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Cloudflareのプライバシーに関する説明
              <span className="sr-only">別タブで開きます</span>
            </a>
            をご確認ください。
          </p>
        </section>
        <section>
          <h2>お問い合わせ</h2>
          <p>
            情報の取り扱いに関するご相談は、
            <a href="/contact/">お問い合わせページ</a>からお送りください。
          </p>
        </section>
        <section>
          <h2>改定について</h2>
          <p>
            サイトの機能や情報の取り扱いを変更した場合は、このページの内容を見直します。
          </p>
        </section>
      </div>
    </section>
  );
}
