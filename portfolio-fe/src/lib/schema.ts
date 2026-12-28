// 問い合わせの入力スキーマ。contactInputSchemaはフォーム入力用、
// contactSchemaは送信時にsubmissionIdとTurnstileトークンを加えたもの。
import * as v from "valibot";
export const contactInputSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "お名前を入力してください"),
    v.maxLength(80, "80文字以内で入力してください"),
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email("メールアドレスを確認してください"),
    v.maxLength(254, "254文字以内で入力してください"),
  ),
  message: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(10, "10文字以上で入力してください"),
    v.maxLength(5000, "5,000文字以内で入力してください"),
  ),
});
export const contactSchema = v.object({
  ...contactInputSchema.entries,
  submissionId: v.pipe(v.string(), v.uuid()),
  turnstileToken: v.pipe(
    v.string(),
    v.minLength(1, "確認を完了してください"),
    v.maxLength(2048),
  ),
});
