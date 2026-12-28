// 問い合わせフォーム。入力→確認→完了の3ステップで、確認画面でTurnstile認証
// （MSW時はモック認証）を通してから送信する。
import { valibotResolver } from "@hookform/resolvers/valibot";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { InferInput } from "valibot";
import { env } from "void/env";
import { sendContact } from "../lib/contact-api";
import { type ContactAttempt, contactAttempt } from "../lib/contact-attempt";
import { mockEnabled, prepareMocks } from "../lib/content-api";
import { contactInputSchema } from "../lib/schema";
import { Button } from "./ui/button";
import { Input, Textarea } from "./ui/input";

type Values = InferInput<typeof contactInputSchema>;
export default function ContactForm() {
  const [step, setStep] = useState<"input" | "confirm" | "success">("input");
  const [values, setValues] = useState<Values | null>(null);
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [mockReady, setMockReady] = useState(false);
  const [receiptId, setReceiptId] = useState("");
  const [attempt, setAttempt] = useState(0);
  // lockはstate反映前の連打も防ぐ同期ロック。receiptは同一内容の再送で
  // submissionIdを使い回し、二重登録を防ぐための保持用。
  const lock = useRef(false);
  const receipt = useRef<ContactAttempt | null>(null);
  const widget = useRef<TurnstileInstance>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, submitCount },
  } = useForm<Values>({
    resolver: valibotResolver(contactInputSchema),
    defaultValues: { name: "", email: "", message: "" },
  });
  const configured =
    mockEnabled || !!(env.VITE_API_BASE_URL && env.VITE_TURNSTILE_SITE_KEY);
  const nameLength = (watch("name") ?? "").length;
  const emailLength = (watch("email") ?? "").length;
  // 本文の文字数は検証と同じく前後の空白を除いて数える。
  const messageLength = (watch("message") ?? "").trim().length;
  const errorEntries = (
    [
      ["name", "お名前", errors.name?.message],
      ["email", "メールアドレス", errors.email?.message],
      ["message", "お問い合わせ内容", errors.message?.message],
    ] as const
  ).filter((entry) => entry[2]);
  // 送信ボタンが押せない理由は、ボタンの近くに常時表示する。
  const sendBlockedReason = sending
    ? "送信しています。完了までお待ちください。"
    : !configured
      ? "お問い合わせフォームは準備中のため、現在送信できません。"
      : mockEnabled && !mockReady
        ? "モックの開始が完了していないため、まだ送信できません。"
        : !token
          ? mockEnabled
            ? "送信するには、上のモック認証を完了してください。"
            : "送信するには、上の認証（Turnstile）を完了してください。"
          : "";
  // ステップ遷移時は見出しへフォーカスを移し、読み上げ・キーボード操作に対応する。
  useEffect(() => {
    if (previousStep.current !== step) {
      heading.current?.focus();
      previousStep.current = step;
    }
  }, [step]);
  useEffect(() => {
    if (!mockEnabled) return;
    let mounted = true;
    setMockReady(false);
    setNotice("");
    prepareMocks()
      .then(() => {
        if (mounted) setMockReady(true);
      })
      .catch(() => {
        if (mounted)
          setNotice("MSWを開始できませんでした。再試行してください。");
      });
    return () => {
      mounted = false;
    };
  }, [attempt]);
  function confirm(input: Values) {
    receipt.current = contactAttempt(receipt.current, input);
    setValues(input);
    setToken("");
    setNotice("");
    setStep("confirm");
  }
  function edit() {
    if (lock.current) return;
    setToken("");
    setNotice("");
    setStep("input");
  }
  // 二重送信防止のため送信中はlockし、トークン未取得・未設定時は送らない。
  // 送信後は成否によらずTurnstileをリセットし、再送には再認証を必須にする。
  async function submit() {
    if (
      lock.current ||
      !values ||
      !token ||
      !configured ||
      (mockEnabled && !mockReady)
    )
      return;
    lock.current = true;
    setSending(true);
    setNotice("");
    try {
      receipt.current = contactAttempt(receipt.current, values);
      const result = await sendContact({
        ...values,
        submissionId: receipt.current.submissionId,
        turnstileToken: token,
      });
      setReceiptId(result.receiptId);
      receipt.current = null;
      reset();
      setValues(null);
      setStep("success");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "受付状況を確認できませんでした。",
      );
    } finally {
      widget.current?.reset();
      setToken("");
      setSending(false);
      lock.current = false;
    }
  }
  return (
    <div className="contact-flow">
      {mockEnabled && (
        <p className="mock-notice">
          MSW
          プレビュー：架空の情報でお試しください。モック送信・保存されません。
        </p>
      )}
      <ol className="contact-steps" aria-label="お問い合わせの手順">
        {["入力", "確認", "完了"].map((label, index) => (
          <li
            key={label}
            aria-current={
              index === ["input", "confirm", "success"].indexOf(step)
                ? "step"
                : undefined
            }
          >
            {label}
          </li>
        ))}
      </ol>
      {step === "input" && (
        <form noValidate onSubmit={handleSubmit(confirm)}>
          <h2 ref={heading} tabIndex={-1} className="form-heading">
            お問い合わせ内容の入力
          </h2>
          {submitCount > 0 && errorEntries.length > 0 && (
            <div className="error-summary" role="alert">
              <p>入力内容に{errorEntries.length}件のエラーがあります。</p>
              <ul>
                {errorEntries.map(([field, label, message]) => (
                  <li key={field}>
                    <a href={`#${field}`}>
                      {label}：{message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
                aria-describedby="name-count name-error"
                {...register("name")}
              />
              <p id="name-count" className="char-count">
                {nameLength} / 80文字
              </p>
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
                aria-describedby="email-count email-error"
                {...register("email")}
              />
              <p id="email-count" className="char-count">
                {emailLength} / 254文字
              </p>
              <p id="email-error" className="error">
                {errors.email?.message}
              </p>
            </div>
          </div>
          <label htmlFor="message">
            お問い合わせ内容 <span>必須・10〜5,000文字</span>
          </label>
          <Textarea
            id="message"
            rows={8}
            maxLength={5000}
            placeholder="ご相談の内容をお聞かせください。"
            aria-invalid={!!errors.message}
            aria-describedby="message-count message-error"
            {...register("message")}
          />
          <p id="message-count" className="char-count">
            {messageLength.toLocaleString()} / 5,000文字
            {messageLength < 10 &&
              `（あと${10 - messageLength}文字以上入力してください）`}
          </p>
          <p id="message-error" className="error">
            {errors.message?.message}
          </p>
          <p className="form-note">
            入力いただいた情報は、お問い合わせへの対応のために使用します。
          </p>
          {!configured && (
            <p id="confirm-blocked-reason" className="error">
              お問い合わせフォームは準備中のため、現在送信できません。
            </p>
          )}
          <Button
            type="submit"
            disabled={!configured}
            aria-describedby={
              !configured ? "confirm-blocked-reason" : undefined
            }
          >
            入力内容を確認
          </Button>
        </form>
      )}
      {step === "confirm" && values && (
        <section aria-busy={sending}>
          <h2 ref={heading} tabIndex={-1} className="form-heading">
            入力内容の確認
          </h2>
          <p className="muted">
            内容をご確認のうえ、認証を完了して送信してください。
          </p>
          <dl className="contact-review">
            <dt>お名前</dt>
            <dd>{values.name}</dd>
            <dt>メールアドレス</dt>
            <dd>{values.email}</dd>
            <dt>お問い合わせ内容</dt>
            <dd className="plain-content">{values.message}</dd>
          </dl>
          <p className="form-note">
            入力いただいた情報は、お問い合わせへの対応のために使用します。
          </p>
          {mockEnabled ? (
            <div className="mock-auth">
              <Button
                type="button"
                variant="outline"
                disabled={!mockReady || sending || !!token}
                onClick={() => setToken("msw-contact-token")}
              >
                {token ? "モック認証済み" : "モック認証を完了する"}
              </Button>
              {!mockReady && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  MSWの開始を再試行
                </Button>
              )}
            </div>
          ) : (
            configured && (
              <Turnstile
                ref={widget}
                siteKey={env.VITE_TURNSTILE_SITE_KEY ?? ""}
                options={{
                  action: "contact",
                  theme: "light",
                  language: "ja",
                  size: "flexible",
                }}
                onSuccess={setToken}
                onExpire={() => {
                  setToken("");
                  setNotice(
                    "認証の有効期限が切れました。もう一度認証してください。",
                  );
                }}
                onError={() => {
                  setToken("");
                  setNotice(
                    "認証を読み込めません。接続を確認して再読み込みしてください。",
                  );
                }}
              />
            )
          )}
          {notice && (
            <p className="error" role="alert">
              {notice}
            </p>
          )}
          {sendBlockedReason && (
            <p id="send-blocked-reason" className="form-note">
              {sendBlockedReason}
            </p>
          )}
          <div className="form-actions">
            <Button
              type="button"
              variant="outline"
              disabled={sending}
              onClick={edit}
            >
              編集へ戻る
            </Button>
            <Button
              type="button"
              disabled={
                sending || !token || !configured || (mockEnabled && !mockReady)
              }
              aria-describedby={
                sendBlockedReason ? "send-blocked-reason" : undefined
              }
              onClick={submit}
            >
              {sending ? "送信しています…" : "この内容で送信する"}
            </Button>
          </div>
        </section>
      )}
      {step === "success" && (
        <section className="contact-success">
          <p className="eyebrow">ありがとうございます</p>
          <h2 ref={heading} tabIndex={-1}>
            お問い合わせを受け付けました。
          </h2>
          <p>
            {mockEnabled
              ? "モック送信が完了しました。実際の受付・保存は行っていません。"
              : "お問い合わせいただき、ありがとうございます。"}
          </p>
          {receiptId && (
            <p className="contact-receipt">
              受付番号：<code>{receiptId}</code>
              <br />
              お問い合わせの際は、この受付番号をお知らせください。
            </p>
          )}
          {!mockEnabled && (
            <p>
              内容を確認のうえ、入力いただいたメールアドレスへ返信します。
              返信まで数日かかる場合があります。自動返信メールは送信していませんので、
              受付番号を控えておいてください。
            </p>
          )}
          <div className="form-actions">
            <a className="button button-primary" href="/">
              トップへ戻る
            </a>
            <a className="button button-outline" href="/portfolio/">
              制作実績を見る
            </a>
          </div>
        </section>
      )}
      {notice && step !== "confirm" && (
        <p className="error" role="alert">
          {notice}
        </p>
      )}
      <p role="status" className="muted">
        {sending ? "送信しています…" : ""}
      </p>
      <noscript>お問い合わせにはJavaScriptを有効にしてください。</noscript>
    </div>
  );
}
