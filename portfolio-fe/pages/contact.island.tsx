// お問い合わせページ。本体はContactForm（island）に任せ、ここは見出しと案内のみ。
import ContactForm from "../src/components/ContactForm" with { island: "load" };
export default function Contact() {
  return (
    <section className="shell section contact-page collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">お問い合わせ</span>
      </nav>
      <p className="eyebrow">お問い合わせ</p>
      <h1>お問い合わせ</h1>
      <p className="lead">制作物へのご質問や、ご相談をお聞かせください。</p>
      <ContactForm />
      <p className="form-note">
        送信する情報の取り扱いは
        <a href="/privacy-policy/">プライバシーポリシー</a>をご確認ください。
      </p>
    </section>
  );
}
