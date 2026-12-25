import type { ReactNode } from "react";

interface Props {
  className?: string;
  children: ReactNode;
}

/** キャラクターの吹き出し。中身が変わったら `key` も変えると、出し直したように動く。 */
export function Bubble({ className = "", children }: Props) {
  return (
    <span
      className={`bg-ink motion-safe:animate-bubble block rounded-2xl rounded-br-sm px-4 py-2 leading-snug wrap-anywhere whitespace-pre-wrap text-black shadow-xl shadow-black/50 ${className}`}
    >
      {children}
    </span>
  );
}
