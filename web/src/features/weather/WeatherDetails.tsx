import type { Weather } from "../../../../contract/weather";
import { japanTime } from "../../components/japan-time";
import { WeatherIcon } from "./WeatherIcon";

interface Props {
  placeName: string;
  weather: Weather;
  /** 前の天気を出しているときに添える文 */
  staleNote: string;
}

export function WeatherDetails({ placeName, weather, staleNote }: Props) {
  const facts = [
    ["体感", degrees(weather.feelsLike)],
    ["最高", degrees(weather.high)],
    ["最低", degrees(weather.low)],
    ["湿度", percent(weather.humidity)],
    ["降水確率", percent(weather.precipChance)],
    ["風", weather.wind],
    ["日の出", time(weather.sunrise)],
    ["日の入り", time(weather.sunset)],
  ].filter(([, value]) => value !== null);

  return (
    <>
      <div className="flex items-end gap-4">
        <WeatherIcon kind={weather.kind} className="size-14" />
        <div>
          <p className="text-lg">
            {placeName} {weather.label}{" "}
            {weather.temperature !== null && (
              <span className="font-display ml-2 text-4xl">
                {degrees(weather.temperature)}
              </span>
            )}
          </p>
          <p className="text-ink-dim mt-1 text-sm">
            {time(weather.fetchedAt)} 時点
            {weather.stale && `。${staleNote}`}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-x-4 gap-y-3">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="text-ink-dim text-xs">{name}</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {weather.forecast.length > 0 && (
        <section className="mt-6">
          <h3 className="font-display mb-2 text-lg">この先</h3>
          <ul className="divide-line divide-y">
            {weather.forecast.map(({ date, high, low, precipChance }) => (
              <li key={date} className="flex justify-between py-2.5">
                <span>{japanTime(new Date(`${date}T00:00+09:00`)).day}</span>
                <span className="text-ink-dim tabular-nums">
                  <span className="text-ink">{degrees(high) ?? "−"}</span>
                  {" / "}
                  {degrees(low) ?? "−"}{" "}
                  {precipChance !== null && (
                    <span className="ml-2">降水 {percent(precipChance)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function degrees(value: number | null): string | null {
  return value === null ? null : `${Math.round(value)}°C`;
}

function percent(value: number | null): string | null {
  return value === null ? null : `${Math.round(value)}%`;
}

function time(iso: string | null): string | null {
  return iso === null ? null : japanTime(new Date(iso)).time;
}
