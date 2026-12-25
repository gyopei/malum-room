import { useRoomHost } from "../../host/room-host";
import { useRefreshWeather, useWeather } from "./use-weather";
import { WeatherDetails } from "./WeatherDetails";

/** 天気の詳しい表示。取り直しもできる。 */
export function WeatherPanel() {
  const { placeName, words } = useRoomHost().contents;
  const { weather, isPending } = useWeather();
  const refresh = useRefreshWeather();
  // 取り直せなかったときは、前の天気か null が返る
  const failed =
    refresh.isError || (refresh.data && (refresh.data.weather?.stale ?? true));

  return (
    <>
      {weather ? (
        <WeatherDetails
          placeName={placeName}
          weather={weather}
          staleNote={words.weather.stale}
        />
      ) : (
        <p className="text-ink-dim">
          {isPending
            ? words.weather.loading(placeName)
            : words.weather.unavailable}
        </p>
      )}
      <button
        type="button"
        disabled={refresh.isPending}
        onClick={() => {
          refresh.mutate();
        }}
        className="bg-ink mt-5 min-h-11 rounded-full px-5 font-bold text-black transition-opacity hover:opacity-85 disabled:opacity-40"
      >
        {refresh.isPending
          ? words.weather.refreshing
          : weather
            ? "取り直す"
            : "もう一度見る"}
      </button>
      {failed && (
        <p role="alert" className="text-danger mt-3 text-sm">
          {words.weather.refreshFailed}
        </p>
      )}
    </>
  );
}
