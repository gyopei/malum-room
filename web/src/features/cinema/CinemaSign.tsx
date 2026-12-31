import { LineIcon } from "../../components/LineIcon";

/** 映画館への看板。 */
export function CinemaSign({ onEnter }: { onEnter: () => void }) {
  return (
    <button
      type="button"
      onClick={onEnter}
      aria-label="映画館への入口"
      className="border-line bg-night/80 hover:bg-surface-raised flex min-h-11 items-center gap-2.5 rounded-md border px-3.5 shadow-xl shadow-black/50 transition-colors"
    >
      <LineIcon path="M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4" />
      <span className="font-display text-lg">映画館</span>
    </button>
  );
}
