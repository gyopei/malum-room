import { useState } from "react";
import { japanTime } from "../../components/japan-time";
import { useRoomHost } from "../../host/room-host";

/** 上映のいちばん上。今日の日付と、キャラクターの絵が出る。 */
export function ProgramHeading() {
  const { character } = useRoomHost().contents;
  const [openedAt] = useState(() => new Date());
  return (
    <div className="flex items-end justify-between gap-4 pt-3">
      <div className="font-display">
        <p className="text-ink-dim text-sm">{japanTime(openedAt).day}</p>
        <p className="mt-1 text-3xl">今週末の上映</p>
      </div>
      <img
        {...character.picture}
        className="size-28 shrink-0 object-contain [image-rendering:var(--room-image-rendering)]"
      />
    </div>
  );
}
