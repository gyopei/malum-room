import type { WeatherSource } from "../../server/src/actions/room-actions";

const DAY = 24 * 60 * 60 * 1000;

const skies = [
  { kind: "clear", label: "晴れ", temperature: 18, precipChance: 0 },
  { kind: "rain", label: "雨", temperature: 12, precipChance: 90 },
  { kind: "cloudy", label: "曇り", temperature: 14, precipChance: 30 },
  { kind: "snow", label: "雪", temperature: -1, precipChance: 80 },
  {
    kind: "partly-cloudy",
    label: "晴れ時々曇り",
    temperature: 16,
    precipChance: 10,
  },
] as const;

/** 見本の天気。取るたびに、次の空模様に変わる。 */
export function sampleWeather(now: () => Date): WeatherSource {
  let turn = 0;
  return () => {
    const sky = skies[turn % skies.length] ?? skies[0];
    turn += 1;
    const today = dayInJapan(now(), 0);
    return Promise.resolve({
      ...sky,
      feelsLike: sky.temperature - 2,
      high: sky.temperature + 3,
      low: sky.temperature - 6,
      humidity: 50,
      wind: "北 3 m/s",
      sunrise: `${today}T06:30:00+09:00`,
      sunset: `${today}T17:00:00+09:00`,
      forecast: [0, 1, 2, 3].map((after) => ({
        date: dayInJapan(now(), after),
        high: sky.temperature + 3 - after,
        low: sky.temperature - 6 - after,
        precipChance: sky.precipChance,
      })),
    });
  };
}

function dayInJapan(now: Date, after: number): string {
  const time = now.getTime() + 9 * (DAY / 24) + after * DAY;
  return new Date(time).toISOString().slice(0, 10);
}
