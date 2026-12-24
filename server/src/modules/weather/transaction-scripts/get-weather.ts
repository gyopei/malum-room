import { weatherReport, type Weather } from "../../../../../contract/weather";
import { isBlank, isFresh, tidy } from "../domain/weather-rules";
import type { WeatherSource } from "../domain/weather-source";
import type {
  FetchedWeather,
  WeatherCache,
} from "../repositories/weather-cache";

interface Tools {
  cache: WeatherCache;
  fetchWeather: WeatherSource;
  now: () => Date;
}

/** 残してある天気が新しければそれを、古ければ取り直して返す。取れなければ、前のものを `stale` にして返す。 */
export async function getWeather(
  tools: Tools,
  { refresh }: { refresh: boolean },
): Promise<Weather | null> {
  const cached = await tools.cache.read();
  if (cached && !refresh && isFresh(cached.fetchedAt, tools.now())) {
    return show(cached, { stale: false });
  }

  try {
    const fetched = await fetchNow(tools);
    await tools.cache.save(fetched);
    return show(fetched, { stale: false });
  } catch (error) {
    console.error("天気を取れなかった", error);
    return cached && show(cached, { stale: true });
  }
}

async function fetchNow({ fetchWeather, now }: Tools): Promise<FetchedWeather> {
  const report = weatherReport.parse(await fetchWeather());
  if (isBlank(report)) throw new Error("返ってきた天気が空だった");
  const fetchedAt = now();
  return { report: tidy(report, fetchedAt), fetchedAt };
}

function show(
  { report, fetchedAt }: FetchedWeather,
  { stale }: { stale: boolean },
): Weather {
  return { ...report, fetchedAt: fetchedAt.toISOString(), stale };
}
