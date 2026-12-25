import { useShelf } from "./use-library";

/** 図書館への看板。読んでいない記事の数が付く。 */
export function LibrarySign({ onEnter }: { onEnter: () => void }) {
  const unread = useShelf().data?.unread.length ?? 0;

  return (
    <button
      type="button"
      onClick={onEnter}
      aria-label={
        unread > 0 ? `図書館への入口（未読${unread}件）` : "図書館への入口"
      }
      className="border-line bg-night/80 hover:bg-surface-raised flex min-h-11 items-center gap-2.5 rounded-md border px-3.5 shadow-xl shadow-black/50 transition-colors"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-2"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 7v13M12 7C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2.5 2-2 5-2.5 9-2.5v-13c-4 0-7 .5-9 2.5Z" />
      </svg>
      <span className="font-display text-lg">図書館</span>
      {unread > 0 && (
        <span className="font-display bg-accent rounded-full px-1.5 text-xs leading-5 text-white">
          {unread}
        </span>
      )}
    </button>
  );
}
