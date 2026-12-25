import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Weather } from "../../contract/weather";
import { WeatherDetails } from "../src/features/weather/WeatherDetails";

const full: Weather = {
  kind: "rain",
  label: "にわか雨",
  temperature: 8.4,
  feelsLike: 6.6,
  high: 12,
  low: -0.4,
  humidity: 48,
  precipChance: 70,
  wind: "北 3 m/s",
  sunrise: "2026-12-24T06:47:00+09:00",
  sunset: "2026-12-24T16:32:00+09:00",
  forecast: [
    { date: "2026-12-24", high: 12, low: -0.4, precipChance: 70 },
    { date: "2026-12-25", high: 10, low: null, precipChance: null },
  ],
  fetchedAt: "2026-12-24T12:05:00.000Z",
  stale: false,
};

/** 画面に出る文字を、区切りごとに `|` でつないだもの。 */
function text(change: Partial<Weather> = {}): string {
  const html = renderToStaticMarkup(
    <WeatherDetails
      placeName="見本町"
      weather={{ ...full, ...change }}
      staleNote="取り直せなかったので、前の天気です"
    />,
  );
  return html
    .replaceAll(/<\/(?:p|dt|dd|h3|li)>/g, "|")
    .replaceAll(/<[^>]+>/g, "");
}

describe("天気の詳しい表示", () => {
  test("値を、四捨五入して単位を付けて並べる", () => {
    expect(text()).toBe(
      [
        "見本町 にわか雨 8°C",
        "21:05 時点",
        ..."体感|7°C|最高|12°C|最低|0°C|湿度|48%|降水確率|70%".split("|"),
        ..."風|北 3 m/s|日の出|06:47|日の入り|16:32".split("|"),
        "この先",
        "12月24日（木）12°C / 0°C 降水 70%",
        "12月25日（金）10°C / − ",
        "",
      ].join("|"),
    );
  });

  test("分からない値は、名前ごと出さない", () => {
    expect(
      text({
        temperature: null,
        feelsLike: null,
        precipChance: null,
        wind: null,
        sunrise: null,
        forecast: [],
      }),
    ).toBe(
      "見本町 にわか雨 |21:05 時点|最高|12°C|最低|0°C|湿度|48%|日の入り|16:32|",
    );
  });

  test("取り直せなかったときは、前の天気だと分かる", () => {
    expect(text({ stale: true })).toContain(
      "21:05 時点。取り直せなかったので、前の天気です",
    );
  });
});
