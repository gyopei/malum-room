import type { WeatherReport } from "../../../../../contract/weather";

const HOUR = 60 * 60 * 1000;
const FORECAST_DAYS = 4;

/** 取ってから1時間のあいだは、取り直さない。 */
export function isFresh(fetchedAt: Date, now: Date): boolean {
  return now.getTime() - fetchedAt.getTime() < HOUR;
}

/** 気温も予報も無いなら、天気が分からなかったとみなす。 */
export function isBlank(report: WeatherReport): boolean {
  return report.temperature === null && report.forecast.length === 0;
}

/** 予報を今日から4日分にし、最高と最低が無ければ今日の予報から補う。 */
export function tidy(report: WeatherReport, now: Date): WeatherReport {
  const today = dateInJapan(now);
  const forecast = report.forecast
    .filter(({ date }) => date >= today)
    .slice(0, FORECAST_DAYS);
  const todays = forecast.find(({ date }) => date === today);
  return {
    ...report,
    high: report.high ?? todays?.high ?? null,
    low: report.low ?? todays?.low ?? null,
    forecast,
  };
}

function dateInJapan(now: Date): string {
  return new Date(now.getTime() + 9 * HOUR).toISOString().slice(0, 10);
}
