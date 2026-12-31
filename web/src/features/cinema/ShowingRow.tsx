import type { Showing } from "../../../../contract/cinema";
import { OpensElsewhere } from "../../components/OpensElsewhere";

interface Props {
  showing: Showing;
  theatre: string;
}

/** 上映1回。押すと公式のページが、右の名前を押すと Filmarks が、別の画面で開く。 */
export function ShowingRow({ showing, theatre }: Props) {
  const { title, startsAt, endsAt, formats, url } = showing;
  return (
    <div className="flex items-stretch">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="hover:bg-surface-raised flex min-w-0 flex-1 gap-4 py-3 transition-colors"
      >
        <span className="font-display w-14 shrink-0 tabular-nums">
          <span className="block text-xl leading-snug">{startsAt}</span>
          {endsAt && (
            <span className="text-ink-dim block text-xs">〜{endsAt}</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block leading-snug font-bold">{title}</span>
          <span className="text-ink-dim mt-1 block text-xs">
            {[theatre, ...formats].join(" · ")}
          </span>
        </span>
      </a>
      <a
        href={`https://filmarks.com/search/movies?q=${encodeURIComponent(title)}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`${title}をFilmarksで見る`}
        className="text-ink-dim hover:text-ink flex shrink-0 items-center gap-1 pl-3 text-xs transition-colors"
      >
        Filmarks
        <OpensElsewhere />
      </a>
    </div>
  );
}
