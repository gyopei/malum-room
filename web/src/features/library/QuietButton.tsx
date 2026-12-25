import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"button">, "className" | "type">;

/** 枠だけの、目立たないボタン。 */
export function QuietButton(props: Props) {
  return (
    <button
      type="button"
      className="border-line hover:bg-surface-raised min-h-11 rounded-full border px-4 text-sm transition-colors disabled:opacity-40"
      {...props}
    />
  );
}
