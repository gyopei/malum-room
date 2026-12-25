import type { ReactNode } from "react";

interface Props {
  /** 戻るボタンの名前 */
  back: string;
  onBack: () => void;
  children: ReactNode;
}

/** 縦に長い画面。下まで送っても、戻るボタンは上に残る。 */
export function ScrollPage({ back, onBack, children }: Props) {
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[600px] px-5 pb-12">
        <div className="bg-dots border-line sticky top-0 z-10 -mx-5 border-b px-5 pt-(--room-safe-top)">
          <button
            type="button"
            onClick={onBack}
            className="text-ink-dim hover:text-ink flex min-h-11 items-center gap-1 pr-3 text-sm transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5 fill-none stroke-current stroke-2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
            {back}
          </button>
        </div>
        {children}
      </div>
    </main>
  );
}
