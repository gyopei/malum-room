import {
  actions,
  type ActionContract,
  InvalidRequest,
  type RoomActions,
} from "../../../contract/actions";
import type { Database } from "../db/database";
import { articlesIn } from "../modules/library/repositories/articles";
import { profileIn } from "../modules/library/repositories/profile";
import { addArticle } from "../modules/library/transaction-scripts/add-article";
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

/** アクションを作る。要求と返事は、動くときにも契約で確かめる。 */
export function createRoomActions({ db, fetchWeather, now }: ServerHost) {
  const weather = { cache: weatherCacheIn(db), fetchWeather, now };
  const articles = articlesIn(db);
  const profile = profileIn(db);

  return {
    getWeather: checked(actions.getWeather, async () => ({
      weather: await getWeather(weather, { refresh: false }),
    })),
    refreshWeather: checked(actions.refreshWeather, async () => ({
      weather: await getWeather(weather, { refresh: true }),
    })),

    getLibrary: checked(actions.getLibrary, async ({ limit }) => ({
      articles: await articles.list(limit),
      profile: await profile.read(),
    })),
    getArticle: checked(actions.getArticle, async ({ id }) => ({
      article: await articles.find(id),
    })),
    addArticle: checked(actions.addArticle, (given) =>
      addArticle({ articles, now }, given),
    ),
    markRead: checked(actions.markRead, async ({ id, read }) => {
      await articles.setReadAt(id, read ? now() : null);
      return { ok: true };
    }),
    deleteArticle: checked(actions.deleteArticle, async ({ id }) => {
      await articles.remove(id);
      return { ok: true };
    }),
    saveProfile: checked(actions.saveProfile, async (given) => ({
      profile: await profile.save(given, now()),
    })),
  } satisfies RoomActions;
}

function checked<Asked, Request, Response>(
  { request, response }: ActionContract<Asked, Request, Response>,
  run: (request: Request) => Promise<Response>,
) {
  return async (asked: unknown): Promise<Response> => {
    const { success, data, error } = request.safeParse(asked);
    if (!success) throw new InvalidRequest(error.message);
    return response.parse(await run(data));
  };
}
