import { createClient } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { fileURLToPath } from "node:url";
import type { WeatherReport } from "../../contract/weather";
import type { ServerHost } from "../src/actions/room-actions";

/** 表だけがある、空の DB。`url` を渡すと、同じ DB をもう一度開ける。 */
export async function openDatabase(url = ":memory:"): Promise<LibSQLDatabase> {
  const db = drizzle(createClient({ url }));
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../migrations", import.meta.url)),
  });
  return db;
}

type Needed = Pick<ServerHost, "db" | "now">;

/** 渡さなかった頼みごとを埋める。確かめることに関係のないものを、テストごとに用意しなくて済む。 */
export function hostWith(given: Needed & Partial<ServerHost>): ServerHost {
  const nobody = () => Promise.reject(new Error("このテストでは頼めない"));
  const idle = { running: false, error: null, asOf: null };
  return {
    fetchWeather: nobody,
    collector: {
      status: () => Promise.resolve(idle),
      start: nobody,
      finish: nobody,
    },
    writeReply: nobody,
    showingsCollector: {
      status: () => Promise.resolve(idle),
      start: nobody,
      finish: nobody,
    },
    ...given,
  };
}

/** 2026年12月24日21時（日本時間）に取った、全部の値がある天気。 */
export const report: WeatherReport = {
  kind: "partly-cloudy",
  label: "晴れ時々曇り",
  temperature: 8.4,
  feelsLike: 6.6,
  high: 12,
  low: 3,
  humidity: 48,
  precipChance: 10,
  wind: "北 3 m/s",
  sunrise: "2026-12-24T06:47:00+09:00",
  sunset: "2026-12-24T16:32:00+09:00",
  forecast: [
    { date: "2026-12-24", high: 12, low: 3, precipChance: 10 },
    { date: "2026-12-25", high: 10, low: 2, precipChance: 60 },
  ],
};
