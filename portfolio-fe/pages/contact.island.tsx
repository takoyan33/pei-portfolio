import ContactForm from "../src/components/ContactForm" with { island: "load" };
import { site } from "../src/lib/site";
export default function Contact() {
  return (
    <section className="shell section contact-page">
      <p className="eyebrow">CONTACT</p>
      <h1>お問い合わせ</h1>
      <p className="lead">制作物へのご質問や、ご相談をお聞かせください。</p>
      <ContactForm />
      {site.github && (
        <p className="form-note">
          送信できない場合は、<a href={site.github}>GitHubプロフィール</a>
          もご利用ください。
        </p>
      )}
    </section>
  );
}
