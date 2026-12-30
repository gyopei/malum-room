import { useState } from "react";
import { japanTime } from "../../../components/japan-time";
import { useRoomHost } from "../../../host/room-host";

interface Props {
  /** 読んでいない記事の数 */
  unread: number;
  /** 読んだ記事の数 */
  read: number;
}

/** 棚のいちばん上。今日の日付と、読んでいない記事の数と、キャラクターの絵が出る。 */
export function ShelfHeading({ unread, read }: Props) {
  const { character, words } = useRoomHost().contents;
  const [openedAt] = useState(() => new Date());

  return (
    <div className="flex items-end justify-between gap-4 pt-3">
      <div className="font-display">
        <p className="text-ink-dim text-sm">{japanTime(openedAt).day}</p>
        <p className="mt-1 text-3xl">
          {unread > 0
            ? `未読 ${unread}冊`
            : read > 0
              ? words.library.allRead
              : words.library.empty}
        </p>
      </div>
      {unread > 0 ? (
        <img
          {...character.offering}
          className="border-line motion-safe:animate-picture size-28 shrink-0 rounded-2xl border object-cover"
        />
      ) : (
        <img
          {...character.picture}
          className="h-28 shrink-0 [image-rendering:var(--room-image-rendering)]"
        />
      )}
    </div>
  );
}
