import { z } from "zod";
import { chatMessage, inputMethod, MESSAGE_MAX } from "./chat";
import {
  collectedDay,
  newTheatre,
  showingDay,
  theatre,
  theatreWithStatus,
} from "./cinema";
import { articleFeedback, feedbackEntry, feedbackSummary } from "./feedback";
import {
  article,
  collectedArticle,
  collectStatus,
  fullArticle,
  newArticle,
  newProfile,
  profile,
} from "./library";
import { newNotification, notification } from "./notifications";
import { weather } from "./weather";

const articleId = z.int().positive();
const notificationId = z.int();
const theatreId = z.int().positive();

/** アクションの名前と、要求と返事の形。画面の外からも、この名前で呼ばれる。 */
export const actions = {
  /** 天気を返す。1時間以内に取ったものがあれば、取り直さない。1度も取れていなければ null。 */
  getWeather: {
    request: z.object({}),
    response: z.object({ weather: weather.nullable() }),
  },
  /** 天気を取り直して返す。取れなければ、前に取ったものを返す。 */
  refreshWeather: {
    request: z.object({}),
    response: z.object({ weather: weather.nullable() }),
  },

  /** 通知を、新しい順に50件まで返す。 */
  getNotifications: {
    request: z.object({}),
    response: z.object({ notifications: z.array(notification) }),
  },
  /** 通知を1件届ける。読むまでは、いちばん新しいものの題が、部屋の吹き出しに出る。 */
  addNotification: {
    request: newNotification,
    response: z.object({ id: z.number() }),
  },
  /** 通知を1件、読んだことにする。 */
  markNotificationRead: {
    request: z.object({ id: notificationId }),
    response: z.object({ ok: z.boolean() }),
  },
  /** 読んでいない通知を全部、読んだことにする。 */
  markAllNotificationsRead: {
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
  },
  /** 通知を1件消す。 */
  deleteNotification: {
    request: z.object({ id: notificationId }),
    response: z.object({ ok: z.boolean() }),
  },

  /**
   * 棚の記事を、本文を付けず、反応を付けて返す。読んでいないものが上で、どちらも新しく並んだ順。
   * 関心プロファイルと、記事を集める仕事の様子も一緒に返す。関心プロファイルは、まだ書いていなければ null。
   */
  getLibrary: {
    request: z.object({ limit: z.int().positive().max(200).default(100) }),
    response: z.object({
      articles: z.array(article.extend(articleFeedback.shape)),
      profile: profile.nullable(),
      status: collectStatus,
    }),
  },
  /** 記事を1件、本文と反応を付けて返す。無ければ null。 */
  getArticle: {
    request: z.object({ id: articleId }),
    response: z.object({
      article: fullArticle.extend(articleFeedback.shape).nullable(),
    }),
  },
  /**
   * 記事を1件、棚に並べる。同じ出典の記事があれば、増やさずに書き換える。
   * そのとき、読んだかどうかは変えない。本文、大事な理由、出典の名前と日付は、渡されなければ前のまま残す。
   */
  addArticle: {
    request: newArticle,
    response: z.object({
      id: z.number(),
      added: z.boolean(),
      updated: z.boolean(),
    }),
  },
  /** 記事を読んだことにする。`read` が false なら、読んでいないことに戻す。 */
  markRead: {
    request: z.object({ id: articleId, read: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
  },
  /**
   * 記事を棚から外す。その記事についての会話と反応も消える。
   * 後で同じ出典の記事を並べると、読んでいない新しい記事になる。
   */
  deleteArticle: {
    request: z.object({ id: articleId }),
    response: z.object({ ok: z.boolean() }),
  },
  /** 関心プロファイルを書き換える。次に記事を集めるときから使われる。 */
  saveProfile: {
    request: newProfile,
    response: z.object({ profile }),
  },

  /** 関心に合う記事を集め始める。終わるのは待たない。今日の分がもう並んでいれば、始めずに `capped` を返す。 */
  collectNews: {
    request: z.object({}),
    response: z.object({
      started: z.boolean(),
      capped: z.boolean(),
      status: collectStatus,
    }),
  },
  /** 集まった記事を棚に並べる。画面からは呼ばず、集めた側が呼ぶ。よいものから順に渡すと、今日の分に足りるまで並べて、通知を届ける。 */
  saveCollectedArticles: {
    request: z.object({ articles: z.array(collectedArticle).max(6) }),
    response: z.object({ added: z.number(), status: collectStatus }),
  },

  /** キャラクターとの会話を、古い順に返す。長くなった会話は、新しいほうから200件まで。`articleId` が null なら、図書館全体についての会話。 */
  getChat: {
    request: z.object({ articleId: articleId.nullable().default(null) }),
    response: z.object({ messages: z.array(chatMessage) }),
  },
  /**
   * キャラクターに話しかけ、返事を待って、言ったことと一緒に返す。どちらも会話に残る。
   * 次に集める記事に効く感想だったときは、反応としても記録する。返事をもらえなければ、何も残さない。
   */
  sendChatMessage: {
    request: z.object({
      articleId: articleId.nullable().default(null),
      message: z.string().trim().min(1).max(MESSAGE_MAX),
      inputMethod: inputMethod.default("text"),
    }),
    response: z.object({ sent: chatMessage, reply: chatMessage }),
  },
  /** 記録した反応を、新しい順に返す。数は、返しきれない古いものも入れて数える。どんな記事を集めるかを見直せるように、関心プロファイルも付ける。 */
  getFeedback: {
    request: z.object({ limit: z.int().positive().max(200).default(50) }),
    response: z.object({
      items: z.array(feedbackEntry),
      summary: feedbackSummary,
      profile: profile.nullable(),
    }),
  },

  /**
   * この週末（金曜の夜、土曜、日曜、月曜）の上映を、日ごとに、始まる時刻の順で返す。火曜からは、次の週末になる。
   * 金曜は、夕方からの回だけを返す。舞台挨拶の回は返さず、数だけを返す。
   */
  getShowings: {
    request: z.object({}),
    response: z.object({
      theatres: z.array(theatreWithStatus),
      days: z.array(showingDay),
      /** 日本時間の、今日の日付 */
      today: z.iso.date(),
    }),
  },
  /** お気に入りの映画館を、渡したものに入れ替える。同じ名前の館は、上映を残したまま、ページだけを書き換える。渡さなかった館は、上映と一緒に消える。 */
  saveTheatres: {
    request: z.object({
      theatres: z
        .array(newTheatre)
        .max(10)
        .refine(
          (given) =>
            new Set(given.map(({ name }) => name)).size === given.length,
          "同じ名前の館が2つある",
        ),
    }),
    response: z.object({ theatres: z.array(theatre) }),
  },
  /** お気に入りの映画館の、この週末の上映を集め始める。1館ずつ別に頼み、終わるのは待たない。始められなかった館があれば `started` が false になる。 */
  collectShowings: {
    request: z.object({}),
    response: z.object({ started: z.boolean() }),
  },
  /** 集まった1館分の上映を並べる。画面からは呼ばず、集めた側が呼ぶ。同じ日の前の分は、まるごと入れ替わる。頼まれた日が無ければ、読み取れなかったことにして、前の分を残す。 */
  saveShowings: {
    request: z.object({
      theatreId,
      days: z
        .array(collectedDay)
        .max(4)
        .refine(
          (given) =>
            new Set(given.map(({ date }) => date)).size === given.length,
          "同じ日付が2つある",
        ),
    }),
    response: z.object({ status: collectStatus }),
  },
};

/** 頼まれたことが、約束や決まりに合わない。頼んだ側が直せるように、理由を書く。 */
export class InvalidRequest extends Error {}

/** アクション1つ分の約束。`Asked` は頼むときの形、`Request` は省いたものを補った後の形。 */
export interface ActionContract<Asked, Request, Response> {
  request: z.ZodType<Request, Asked>;
  response: z.ZodType<Response>;
}

type Actions = typeof actions;

export type ActionName = keyof Actions;
export type ActionRequest<Name extends ActionName> = z.input<
  Actions[Name]["request"]
>;
export type ActionResponse<Name extends ActionName> = z.infer<
  Actions[Name]["response"]
>;

/** アクションを関数として並べたもの。サーバーが作り、画面が受け取る。 */
export type RoomActions = {
  [Name in ActionName]: (
    request: ActionRequest<Name>,
  ) => Promise<ActionResponse<Name>>;
};

export function isActionName(name: string): name is ActionName {
  return Object.hasOwn(actions, name);
}
