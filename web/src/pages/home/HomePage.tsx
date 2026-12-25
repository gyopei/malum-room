import { useState } from "react";
import { japanTime } from "../../components/japan-time";
import { Sheet } from "../../components/Sheet";
import { LibrarySign } from "../../features/library/LibrarySign";
import { useWeather } from "../../features/weather/use-weather";
import { WeatherPanel } from "../../features/weather/WeatherPanel";
import { WeatherSummary } from "../../features/weather/WeatherSummary";
import { useRoomHost } from "../../host/room-host";
import { Character } from "./Character";
import { Clock } from "./Clock";

/** お部屋。時計と天気の下に、ほかの場所への看板と、キャラクターがいる。 */
export function HomePage({ onEnterLibrary }: { onEnterLibrary: () => void }) {
  const { character, backdrop } = useRoomHost().contents;
  const { weather } = useWeather();
  const [line, setLine] = useState(character.greeting);
  const [pokes, setPokes] = useState(0);
  const [showsWeather, setShowsWeather] = useState(false);

  const poke = () => {
    const lines = character.linesFor({
      hour: japanTime(new Date()).hour,
      weather: weather?.kind ?? null,
    });
    setLine(lines[pokes % lines.length] ?? character.greeting);
    setPokes(pokes + 1);
  };

  const openWeather = () => {
    setLine(character.greeting);
    setShowsWeather(true);
  };

  return (
    <main className="relative mx-auto flex h-full max-w-[600px] flex-col overflow-hidden">
      <h1 className="sr-only">{character.name}のお部屋</h1>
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
        <WeatherSummary onOpen={openWeather} />
      </header>
      <div className="[container-type:size] relative flex flex-1 items-end justify-center px-4">
        <Character line={line} pokes={pokes} onPoke={poke} />
        <nav aria-label="ほかの場所" className="absolute top-5 left-4">
          <LibrarySign onEnter={onEnterLibrary} />
        </nav>
      </div>

      {showsWeather && (
        <Sheet
          title="天気"
          onClose={() => {
            setShowsWeather(false);
          }}
        >
          <WeatherPanel />
        </Sheet>
      )}
    </main>
  );
}
