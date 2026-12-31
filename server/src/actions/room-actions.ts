import {
  actions,
  type ActionContract,
  InvalidRequest,
  type RoomActions,
} from "../../../contract/actions";
import type { NewNotification } from "../../../contract/notifications";
import type { Database } from "../db/database";
import type {
  ShowingsCollector,
  ShowingsRequest,
} from "../modules/cinema/domain/showings-collector";
import { daysIn } from "../modules/cinema/repositories/days";
import { theatresIn } from "../modules/cinema/repositories/theatres";
import {
  collectShowings,
  saveShowings,
} from "../modules/cinema/transaction-scripts/collect-showings";
import { listShowings } from "../modules/cinema/transaction-scripts/list-showings";
import { ARRIVAL_SOURCE } from "../modules/library/domain/arrival-notice";
import { feedbackOn, summarize } from "../modules/library/domain/feedback";
import type {
  CollectRequest,
  NewsCollector,
} from "../modules/library/domain/news-collector";
import type {
  Reply,
  ReplyWriter,
  SpokenTo,
} from "../modules/library/domain/reply-writer";
import { articlesIn } from "../modules/library/repositories/articles";
import { chatIn } from "../modules/library/repositories/chat";
import { feedbackIn } from "../modules/library/repositories/feedback";
import { profileIn } from "../modules/library/repositories/profile";
import { addArticle } from "../modules/library/transaction-scripts/add-article";
import {
  collectNews,
  saveCollectedArticles,
} from "../modules/library/transaction-scripts/collect-news";
import { markRead } from "../modules/library/transaction-scripts/mark-read";
import { removeArticle } from "../modules/library/transaction-scripts/remove-article";
import { talk } from "../modules/library/transaction-scripts/talk";
import { notificationsIn } from "../modules/notifications/repositories/notifications";
import type { WeatherSource } from "../modules/weather/domain/weather-source";
import { weatherCacheIn } from "../modules/weather/repositories/weather-cache";
import { getWeather } from "../modules/weather/transaction-scripts/get-weather";

export type {
  CollectRequest,
  NewsCollector,
  Reply,
  ReplyWriter,
  ShowingsCollector,
  ShowingsRequest,
  SpokenTo,
  WeatherSource,
};

/** サーバーが、動かす場所から受け取るもの。 */
export interface ServerHost {
  db: Database;
  fetchWeather: WeatherSource;
  collector: NewsCollector;
  writeReply: ReplyWriter;
  showingsCollector: ShowingsCollector;
  now: () => Date;
}

/** アクションを作る。要求と返事は、動くときにも契約で確かめる。 */
export function createRoomActions(host: ServerHost) {
  const { db, collector, writeReply, now } = host;
  const weather = {
    cache: weatherCacheIn(db),
    fetchWeather: host.fetchWeather,
    now,
  };
  const articles = articlesIn(db);
  const profile = profileIn(db);
  const chat = chatIn(db);
  const feedback = feedbackIn(db);
  const notifications = notificationsIn(db);
  const settleArrivals = () =>
    notifications.markReadFrom(ARRIVAL_SOURCE, now());
  const collecting = {
    articles,
    feedback,
    profile,
    collector,
    notify: (given: NewNotification) => notifications.add(given, now()),
    now,
  };
  const theatres = theatresIn(db);
  const days = daysIn(db);
  const screening = {
    theatres,
    days,
    collector: host.showingsCollector,
    now,
  };
  const talking = { articles, chat, feedback, profile, writeReply, now };

  return {
    getWeather: checked(actions.getWeather, async () => ({
      weather: await getWeather(weather, { refresh: false }),
    })),
    refreshWeather: checked(actions.refreshWeather, async () => ({
      weather: await getWeather(weather, { refresh: true }),
    })),

    getNotifications: checked(actions.getNotifications, async () => ({
      notifications: await notifications.list(),
    })),
    addNotification: checked(actions.addNotification, async (given) => ({
      id: await notifications.add(given, now()),
    })),
    markNotificationRead: checked(
      actions.markNotificationRead,
      async ({ id }) => {
        await notifications.markRead(id, now());
        return { ok: true };
      },
    ),
    markAllNotificationsRead: checked(
      actions.markAllNotificationsRead,
      async () => {
        await notifications.markAllRead(now());
        return { ok: true };
      },
    ),
    deleteNotification: checked(actions.deleteNotification, async ({ id }) => {
      await notifications.remove(id);
      return { ok: true };
    }),

    getLibrary: checked(actions.getLibrary, async ({ limit }) => {
      const shelved = await articles.list(limit);
      const entries = await feedback.list();
      return {
        articles: shelved.map((article) => ({
          ...article,
          ...feedbackOn(article.id, entries),
        })),
        profile: await profile.read(),
        status: await collector.status(),
      };
    }),
    getArticle: checked(actions.getArticle, async ({ id }) => {
      const article = await articles.find(id);
      const entries = await feedback.list();
      return { article: article && { ...article, ...feedbackOn(id, entries) } };
    }),
    addArticle: checked(actions.addArticle, (given) =>
      addArticle({ articles, now }, given),
    ),
    markRead: checked(actions.markRead, async (change) => {
      await markRead({ articles, settleArrivals, now }, change);
      return { ok: true };
    }),
    deleteArticle: checked(actions.deleteArticle, async ({ id }) => {
      await removeArticle({ articles, chat, feedback, settleArrivals }, id);
      return { ok: true };
    }),
    saveProfile: checked(actions.saveProfile, async (given) => ({
      profile: await profile.save(given, now()),
    })),
    collectNews: checked(actions.collectNews, () => collectNews(collecting)),
    saveCollectedArticles: checked(
      actions.saveCollectedArticles,
      ({ articles }) => saveCollectedArticles(collecting, articles),
    ),

    getChat: checked(actions.getChat, async ({ articleId }) => ({
      messages: await chat.list(articleId),
    })),
    sendChatMessage: checked(actions.sendChatMessage, (spoken) =>
      talk(talking, spoken),
    ),
    getFeedback: checked(actions.getFeedback, async ({ limit }) => {
      const entries = await feedback.list();
      return {
        items: entries.slice(0, limit),
        summary: summarize(entries),
        profile: await profile.read(),
      };
    }),

    getShowings: checked(actions.getShowings, () => listShowings(screening)),
    saveTheatres: checked(actions.saveTheatres, async (given) => {
      await theatres.replace(given.theatres);
      return { theatres: await theatres.list() };
    }),
    collectShowings: checked(actions.collectShowings, () =>
      collectShowings(screening),
    ),
    saveShowings: checked(actions.saveShowings, (given) =>
      saveShowings(screening, given),
    ),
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
