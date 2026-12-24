import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** 下から出るパネル。背景を押すか Escape でも閉じる。 */
export function Sheet({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="bg-surface border-line text-ink motion-safe:animate-sheet mx-auto mt-auto mb-0 max-h-[84dvh] w-full max-w-[600px] overflow-y-auto rounded-t-[28px] border-t backdrop:bg-black/60"
    >
      <div className="px-5 pb-[calc(1.5rem+var(--room-inset-bottom))]">
        <header className="bg-surface sticky top-0 z-10 flex items-center justify-between py-4">
          <h2 className="font-display text-2xl">{title}</h2>
          <button
            type="button"
            onClick={close}
            aria-label={`${title}を閉じる`}
            className="border-line hover:bg-surface-raised flex size-11 items-center justify-center rounded-full border transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5 fill-none stroke-current stroke-2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
