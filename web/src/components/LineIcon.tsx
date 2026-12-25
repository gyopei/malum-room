interface Props {
  /** 24×24 のマスに描く線 */
  path: string;
  className?: string;
}

/** 線だけのアイコン。読み上げないので、意味は、隣の文字かボタンの名前で伝える。 */
export function LineIcon({ path, className = "size-5" }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`fill-none stroke-current stroke-2 ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
