import { valibotResolver } from "@hookform/resolvers/valibot";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { InferInput } from "valibot";
import { env } from "void/env";
import { contactSchema } from "../lib/schema";
import { Button } from "./ui/button";
import { Input, Textarea } from "./ui/input";

type Values = InferInput<typeof contactSchema>;
export default function ContactForm() {
  const widget = useRef<TurnstileInstance>(null);
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: valibotResolver(contactSchema),
    defaultValues: { name: "", email: "", message: "", turnstileToken: "" },
  });
  const siteKey = env.VITE_TURNSTILE_SITE_KEY;
  const api = env.VITE_API_BASE_URL;
  const invalidate = () => setValue("turnstileToken", "");
  async function submit(values: Values) {
    setNotice("");
    setSent(false);
    try {
      const response = await fetch(`${api}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          result?.error || "送信できませんでした。時間をおいてお試しください。",
        );
      }
      setSent(true);
      setNotice("お問い合わせを受け付けました。ありがとうございます。");
      reset();
    } catch (error) {
      setNotice(
        error instanceof Error && error.name !== "TimeoutError"
          ? error.message
          : "接続がタイムアウトしました。時間をおいてお試しください。",
      );
    } finally {
      widget.current?.reset();
      invalidate();
    }
  }
  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-grid">
        <div>
          <label htmlFor="name">
            お名前 <span>必須</span>
          </label>
          <Input
            id="name"
            autoComplete="name"
            maxLength={80}
            aria-invalid={!!errors.name}
            aria-describedby="name-error"
            {...register("name")}
          />
          <p id="name-error" className="error">
            {errors.name?.message}
          </p>
        </div>
        <div>
          <label htmlFor="email">
            メールアドレス <span>必須</span>
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            aria-invalid={!!errors.email}
            aria-describedby="email-error"
            {...register("email")}
          />
          <p id="email-error" className="error">
            {errors.email?.message}
          </p>
        </div>
      </div>
      <label htmlFor="message">
        お問い合わせ内容 <span>必須</span>
      </label>
      <Textarea
        id="message"
        rows={6}
        maxLength={5000}
        placeholder="ご相談内容を10文字以上でお聞かせください。"
        aria-invalid={!!errors.message}
        aria-describedby="message-error"
        {...register("message")}
      />
      <p id="message-error" className="error">
        {errors.message?.message}
      </p>
      <p className="form-note">
        入力いただいた情報は、お問い合わせへの返信のために使用します。
      </p>
      <input type="hidden" {...register("turnstileToken")} />
      {siteKey && api ? (
        <Turnstile
          ref={widget}
          siteKey={siteKey}
          options={{ action: "contact", theme: "auto", language: "ja" }}
          onSuccess={(token) =>
            setValue("turnstileToken", token, { shouldValidate: true })
          }
          onExpire={invalidate}
          onError={() => {
            invalidate();
            setNotice(
              "認証を読み込めません。接続を確認して再読み込みしてください。",
            );
          }}
        />
      ) : (
        <p className="error">お問い合わせフォームは準備中です。</p>
      )}
      <p className="error">{errors.turnstileToken?.message}</p>
      <Button type="submit" disabled={isSubmitting || !siteKey || !api}>
        {isSubmitting ? "送信しています…" : "お問い合わせを送信"}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className={sent ? "success" : "error"}
      >
        {notice}
      </p>
    </form>
  );
}
