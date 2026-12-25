import type { ReactNode } from "react";
import { Bubble } from "../../components/Bubble";
import { japanTime } from "../../components/japan-time";
import { useNow } from "../../components/use-now";
import { useNotifications } from "../../features/notifications/use-notifications";
import { useWeather } from "../../features/weather/use-weather";
import { WeatherIcon } from "../../features/weather/WeatherIcon";
import { useRoomHost } from "../../host/room-host";

/** 置かれた箱いっぱいに広がる、お部屋の一角。箱が大きいほど、出すものが増える。押すと何が起きるかは置く側が決めるので、押すところは無い。 */
export function WidgetPage() {
  const { character, backdrop } = useRoomHost().contents;
  const { weather } = useWeather();
  const { unread = [] } = useNotifications().data ?? {};
  const { time, day } = japanTime(useNow());

  return (
    <main
      aria-label={`${character.name}のお部屋`}
      className="[container-type:size] relative size-full"
    >
      <img
        src={backdrop}
        alt=""
        className="absolute inset-0 size-full object-cover [image-rendering:var(--room-image-rendering)]"
      />
      <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/45 to-transparent" />
      <img
        src={character.picture.src}
        alt={character.picture.alt}
        className="absolute right-0 bottom-0 h-3/5 w-[54%] object-contain object-bottom drop-shadow-xl [image-rendering:var(--room-image-rendering)] widget-wide:h-[88%] widget-wide:w-[46%]"
      />
      <div className="absolute inset-0 flex flex-col items-start gap-1.5 p-4 [text-shadow:0_2px_10px_rgb(0_0_0/0.9)]">
        <p className="font-display text-3xl leading-none tabular-nums widget-wide:text-5xl">
          {time}
        </p>
        <p className="hidden text-sm font-medium widget-wide:block">{day}</p>
        {weather && (
          <Chip>
            <WeatherIcon kind={weather.kind} className="size-4" />
            {weather.label}
            {weather.temperature !== null && (
              <span className="font-display">
                {Math.round(weather.temperature)}°C
              </span>
            )}
          </Chip>
        )}
        {unread.length > 0 && (
          <Chip>
            <span className="bg-accent size-2 rounded-full" />
            通知 {unread.length}件
          </Chip>
        )}
        <div className="mt-1.5 hidden max-w-[55%] text-sm [text-shadow:none] widget-large:block">
          <Bubble>
            <span className="line-clamp-4">
              {unread[0]?.title ?? character.greeting}
            </span>
          </Bubble>
        </div>
      </div>
    </main>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 rounded-full bg-black/60 px-2 whitespace-nowrap py-0.5 text-xs widget-wide:px-2.5 widget-wide:py-1 widget-wide:text-sm">
      {children}
    </p>
  );
}
