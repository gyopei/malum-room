import { useLayoutEffect, useRef, type ReactNode } from "react";
import { LineIcon } from "./LineIcon";

interface Props {
  /** パネルの名前。見出しにも出る */
  title: string;
  /** 見出しに、名前だけでなく絵なども出したいときに渡す */
  heading?: ReactNode;
  /** 中身が少なくても、いちばん高く開く */
  tall?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** 下から出るパネル。背景を押すか Escape でも閉じる。 */
export function Sheet({ title, heading, tall, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => dialog.current?.showModal(), []);
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={`bg-surface border-line text-ink motion-safe:animate-sheet mx-auto mt-auto mb-0 w-full max-w-[600px] flex-col rounded-t-[28px] border-t backdrop:bg-black/60 open:flex ${tall ? "h-[84dvh]" : "max-h-[84dvh]"}`}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 px-5 py-4">
        {heading ?? <h2 className="font-display text-2xl">{title}</h2>}
        <button
          type="button"
          onClick={close}
          aria-label={`${title}を閉じる`}
          className="border-line hover:bg-surface-raised flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors"
        >
          <LineIcon path="M6 6l12 12M18 6L6 18" />
        </button>
      </header>
      <div className="min-h-0 flex-auto overflow-y-auto px-5 pb-[calc(1.5rem+var(--room-inset-bottom))]">
        {children}
      </div>
    </dialog>
  );
}
