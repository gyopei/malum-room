import { useState } from "react";
import { Bubble } from "../../components/Bubble";
import { japanTime } from "../../components/japan-time";
import { Sheet } from "../../components/Sheet";
import { CinemaSign } from "../../features/cinema/CinemaSign";
import { LibrarySign } from "../../features/library/LibrarySign";
import { NotificationBubble } from "../../features/notifications/NotificationBubble";
import { NotificationPanel } from "../../features/notifications/NotificationPanel";
import { useNotifications } from "../../features/notifications/use-notifications";
import { useWeather } from "../../features/weather/use-weather";
import { WeatherPanel } from "../../features/weather/WeatherPanel";
import { WeatherSummary } from "../../features/weather/WeatherSummary";
import { useRoomHost } from "../../host/room-host";
import { Character } from "./Character";
import { Clock } from "./Clock";

interface Props {
  /** 看板を押して、ほかの場所へ行く */
  onEnter: (place: "library" | "cinema") => void;
}

/** 部屋。時計と天気の下に、ほかの場所への看板と、キャラクターがいる。 */
export function HomePage({ onEnter }: Props) {
  const { character, backdrop } = useRoomHost().contents;
  const { weather } = useWeather();
  const { unread = [] } = useNotifications().data ?? {};
  const [newest] = unread;
  /** つつかれて言ったセリフ。言っていなければ null で、通知か挨拶が吹き出しに出る */
  const [line, setLine] = useState<string | null>(null);
  const [pokes, setPokes] = useState(0);
  const [panel, setPanel] = useState<"weather" | "notifications" | null>(null);

  const poke = () => {
    const lines = character.linesFor({
      hour: japanTime(new Date()).hour,
      weather: weather?.kind ?? null,
      hasUnread: unread.length > 0,
    });
    setLine(lines[pokes % lines.length] ?? null);
    setPokes(pokes + 1);
  };

  const open = (next: "weather" | "notifications") => {
    setLine(null);
    setPanel(next);
  };
  const close = () => {
    setPanel(null);
  };

  return (
    <main className="relative mx-auto flex h-full max-w-[600px] flex-col overflow-hidden">
      <h1 className="sr-only">{character.name}の部屋</h1>
      <img
        src={backdrop}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover [image-rendering:var(--room-image-rendering)]"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-linear-to-b from-black/80 via-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-linear-to-t from-black/90 via-black/50 to-transparent" />

      <header className="relative px-6 pt-[calc(1.25rem+var(--room-safe-top))] [text-shadow:0_2px_12px_rgb(0_0_0/0.9)]">
        <Clock />
        <WeatherSummary
          onOpen={() => {
            open("weather");
          }}
        />
      </header>
      <div className="[container-type:size] relative flex flex-1 items-end justify-center px-4">
        <Character
          bubble={
            newest && line === null ? (
              <NotificationBubble
                notification={newest}
                unreadCount={unread.length}
                onOpen={() => {
                  open("notifications");
                }}
              />
            ) : (
              <Bubble key={line} className="font-display text-lg">
                {line ?? character.greeting}
              </Bubble>
            )
          }
          pokes={pokes}
          onPoke={poke}
        />
        <nav
          aria-label="ほかの場所"
          className="absolute top-5 left-4 flex flex-col items-start gap-3"
        >
          <LibrarySign
            onEnter={() => {
              onEnter("library");
            }}
          />
          <CinemaSign
            onEnter={() => {
              onEnter("cinema");
            }}
          />
        </nav>
      </div>

      {panel === "weather" && (
        <Sheet title="天気" onClose={close}>
          <WeatherPanel />
        </Sheet>
      )}
      {panel === "notifications" && (
        <Sheet title="通知" onClose={close}>
          <NotificationPanel />
        </Sheet>
      )}
    </main>
  );
}
