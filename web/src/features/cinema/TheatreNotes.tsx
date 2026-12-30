import type { ShowingDay, Theatre } from "../../../../contract/cinema";
import { japanTime } from "../../components/japan-time";
import { useRoomHost } from "../../host/room-host";

interface Props {
  day: ShowingDay;
  theatres: Theatre[];
}

/** 館ごとに、いつ集めたかと、上映が並んでいなければその理由を伝える。並べなかった回の数も出す。 */
export function TheatreNotes({ day, theatres }: Props) {
  const words = useRoomHost().contents.words.cinema;
  return (
    <div className="mt-4 space-y-1.5 text-sm">
      <ul aria-label="館ごとの様子" className="space-y-1.5">
        {day.theatres.map(({ theatreId, state, isUnreadable, collectedAt }) => {
          const name = theatres.find(({ id }) => id === theatreId)?.name ?? "";
          const isUnknown = isUnreadable && !collectedAt;
          return (
            <li key={theatreId}>
              {isUnreadable && (
                <span className="text-danger mr-2">
                  {words[collectedAt ? "outdated" : "unreadable"](name)}
                </span>
              )}
              {state !== "showing" && !isUnknown && (
                <span className="mr-2">{words[state](name)}</span>
              )}
              {collectedAt && (
                <span className="font-display text-ink-dim inline-block text-xs">
                  {state === "showing" && !isUnreadable && `${name} · `}
                  {japanTime(new Date(collectedAt)).dateTime} に収集
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {day.stageGreetings > 0 && (
        <p className="text-ink-dim text-xs">
          除いた回 {day.stageGreetings}件（舞台挨拶）
        </p>
      )}
    </div>
  );
}
