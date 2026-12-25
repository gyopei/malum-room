import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"button">, "type">;

/** 枠だけの、目立たないボタン。中には、アイコンと文字を並べて書ける。 */
export function QuietButton({ className = "", ...props }: Props) {
  return (
    <button
      type="button"
      className={`border-line hover:bg-surface-raised inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors disabled:opacity-40 ${className}`}
      {...props}
    />
  );
}
