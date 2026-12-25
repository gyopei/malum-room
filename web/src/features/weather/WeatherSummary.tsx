import { useRoomHost } from "../../host/room-host";
import { useWeather } from "./use-weather";
import { WeatherIcon } from "./WeatherIcon";

/** 部屋の絵の上に出す、1行の天気。押すと詳しい表示を開く。 */
export function WeatherSummary({ onOpen }: { onOpen: () => void }) {
  const { placeName, words } = useRoomHost().contents;
  const { weather, isPending } = useWeather();

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="flex min-h-11 items-center gap-2 pr-3 text-left"
    >
      <WeatherIcon kind={weather?.kind} className="size-6" />
      {weather ? (
        <span>
          {placeName} {weather.label}{" "}
          {weather.temperature !== null && (
            <span className="font-display ml-1 text-xl">
              {Math.round(weather.temperature)}°C
            </span>
          )}{" "}
          {weather.high !== null && weather.low !== null && (
            <span className="text-ink-on-room ml-1 text-sm">
              {Math.round(weather.high)}° / {Math.round(weather.low)}°
            </span>
          )}
        </span>
      ) : (
        <span className="text-ink-on-room">
          {isPending
            ? words.weather.loading(placeName)
            : words.weather.unavailable}
        </span>
      )}
    </button>
  );
}
