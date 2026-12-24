import { z } from "zod";

/** 天気の種類。アイコンとセリフの出し分けに使う。画面に出す言葉は `label` に入る。 */
export const weatherKind = z.enum([
  "clear",
  "partly-cloudy",
  "cloudy",
  "rain",
  "snow",
]);

const degrees = z.number().nullable();
const percent = z.number().nullable();

/** 外から取ってきた天気。気温は℃。分からないところは null にする。 */
export const weatherReport = z.object({
  kind: weatherKind,
  /** 「晴れ時々曇り」のように、そのまま画面に出す言葉 */
  label: z.string().min(1),
  temperature: degrees,
  feelsLike: degrees,
  high: degrees,
  low: degrees,
  humidity: percent,
  precipChance: percent,
  wind: z.string().nullable(),
  sunrise: z.iso.datetime({ offset: true }).nullable(),
  sunset: z.iso.datetime({ offset: true }).nullable(),
  forecast: z.array(
    z.object({
      date: z.iso.date(),
      high: degrees,
      low: degrees,
      precipChance: percent,
    }),
  ),
});

/** 画面に出す天気。 */
export const weather = weatherReport.extend({
  fetchedAt: z.iso.datetime(),
  /** 取り直せなかったので、前に取ったものを出している */
  stale: z.boolean(),
});

export type WeatherKind = z.infer<typeof weatherKind>;
export type WeatherReport = z.infer<typeof weatherReport>;
export type Weather = z.infer<typeof weather>;
