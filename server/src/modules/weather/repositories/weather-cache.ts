import { eq } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import {
  weatherReport,
  type WeatherReport,
} from "../../../../../contract/weather";
import type { Database } from "../../../db/database";

const weatherCache = sqliteTable("weather_cache", {
  id: integer("id").primaryKey(),
  payload: text("payload").notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
});

export interface FetchedWeather {
  report: WeatherReport;
  fetchedAt: Date;
}

export interface WeatherCache {
  read(): Promise<FetchedWeather | null>;
  save(fetched: FetchedWeather): Promise<void>;
}

/** 最後に取った天気。1行だけ持ち、取るたびに書き換える。 */
export function weatherCacheIn(db: Database): WeatherCache {
  const id = 1;
  return {
    async read() {
      const [row] = await db
        .select()
        .from(weatherCache)
        .where(eq(weatherCache.id, id));
      const report = row && parse(row.payload);
      return report ? { report, fetchedAt: row.fetchedAt } : null;
    },

    async save({ report, fetchedAt }) {
      const row = { payload: JSON.stringify(report), fetchedAt };
      await db
        .insert(weatherCache)
        .values({ id, ...row })
        .onConflictDoUpdate({ target: weatherCache.id, set: row });
    },
  };
}

/** 形を変える前に残したものは読めない。無かったことにして、取り直してもらう。 */
function parse(payload: string): WeatherReport | null {
  try {
    return weatherReport.parse(JSON.parse(payload));
  } catch {
    return null;
  }
}
