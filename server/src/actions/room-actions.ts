import {
  actions,
  type ActionContract,
  type RoomActions,
} from "../../../contract/actions";
import type { Database } from "../db/database";
import type { WeatherSource } from "../modules/weather/domain/weather-source";
import { weatherCacheIn } from "../modules/weather/repositories/weather-cache";
import { getWeather } from "../modules/weather/transaction-scripts/get-weather";

export type { WeatherSource };

/** サーバーが、動かす場所から受け取るもの。 */
export interface ServerHost {
  db: Database;
  fetchWeather: WeatherSource;
  now: () => Date;
}

/** 要求の形が、契約と違う。 */
export class InvalidRequest extends Error {}

/** アクションを作る。要求と返事は、動くときにも契約で確かめる。 */
export function createRoomActions({ db, fetchWeather, now }: ServerHost) {
  const weather = { cache: weatherCacheIn(db), fetchWeather, now };

  return {
    getWeather: checked(actions.getWeather, async () => ({
      weather: await getWeather(weather, { refresh: false }),
    })),
    refreshWeather: checked(actions.refreshWeather, async () => ({
      weather: await getWeather(weather, { refresh: true }),
    })),
  } satisfies RoomActions;
}

function checked<Request, Response>(
  { request, response }: ActionContract<Request, Response>,
  run: (request: Request) => Promise<Response>,
) {
  return async (asked: unknown): Promise<Response> => {
    const { success, data, error } = request.safeParse(asked);
    if (!success) throw new InvalidRequest(error.message);
    return response.parse(await run(data));
  };
}
