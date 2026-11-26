import type { ComponentProps } from "react";
export function Input(props: ComponentProps<"input">) {
  return <input className="input" {...props} />;
}
export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea className="input" {...props} />;
}
