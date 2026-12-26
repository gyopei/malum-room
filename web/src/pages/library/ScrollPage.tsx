import type { ReactNode } from "react";
import { LineIcon } from "../../components/LineIcon";

interface Props {
  /** 戻るボタンの名前 */
  back: string;
  onBack: () => void;
  children: ReactNode;
}

/** 縦に長い画面。下まで送っても、戻るボタンは上に残る。下は、右下のボタンに隠れない分だけ空けてある。 */
export function ScrollPage({ back, onBack, children }: Props) {
  return (
    <main className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[600px] px-5 pb-28">
        <div className="bg-dots border-line sticky top-0 z-10 -mx-5 border-b px-5 pt-(--room-safe-top)">
          <button
            type="button"
            onClick={onBack}
            className="text-ink-dim hover:text-ink flex min-h-11 items-center gap-1 pr-3 text-sm transition-colors"
          >
            <LineIcon path="M15 5l-7 7 7 7" />
            {back}
          </button>
        </div>
        {children}
      </div>
    </main>
  );
}
