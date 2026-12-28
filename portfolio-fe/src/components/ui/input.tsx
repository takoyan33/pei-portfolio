// 共通の入力欄。見た目は .input クラスに集約し、属性はそのまま渡す。
import type { ComponentProps } from "react";
export function Input(props: ComponentProps<"input">) {
  return <input className="input" {...props} />;
}
export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea className="input" {...props} />;
}
