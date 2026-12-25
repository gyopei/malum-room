import { beforeEach, describe, expect, test } from "bun:test";
import type { ActionRequest } from "../../contract/actions";
import {
  createRoomActions,
  type CollectRequest,
  type Reply,
} from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

const start = new Date("2026-12-24T21:00:00+09:00");

let now: Date;
let actions: ReturnType<typeof createRoomActions>;
/** 次の返事に付ける反応。 */
let feedback: Reply["feedback"];
/** 集め役に渡されたこと。 */
let asked: CollectRequest[];

beforeEach(async () => {
  now = start;
  feedback = null;
  asked = [];
  const idle = { running: false, error: null, asOf: null };
  actions = createRoomActions(
    hostWith({
      db: await openDatabase(),
      now: () => now,
      writeReply: () => Promise.resolve({ text: "聞いた", feedback }),
      collector: {
        status: () => Promise.resolve(idle),
        start: (request) => {
          asked.push(request);
          return Promise.resolve(idle);
        },
        finish: () => Promise.resolve(idle),
      },
    }),
  );
});

/** 番号が同じなら、出典も同じ記事。 */
function shelve(number: number, category: string) {
  return actions.addArticle({
    title: `記事${number}`,
    summary: `要約${number}`,
    category,
    sourceUrl: `https://example.com/${number}`,
  });
}

/** 1分ずつ間を空けて、感想を言う。`articleId` が null なら、図書館全体への感想。 */
async function react(
  articleId: number | null,
  given: NonNullable<Reply["feedback"]>,
  more: Partial<ActionRequest<"sendChatMessage">> = {},
) {
  feedback = given;
  await actions.sendChatMessage({ articleId, message: "感想", ...more });
  now = new Date(now.getTime() + 60 * 1000);
}

const liked = { rating: "interested", comment: "" } as const;
const disliked = { rating: "not_interested", comment: "" } as const;
const wish = (comment: string) => ({ rating: null, comment });

describe("記録した反応", () => {
  test("棚の記事にも、開いた記事にも、その記事への反応を古い順で付ける", async () => {
    await shelve(1, "空");
    await shelve(2, "海");
    await react(1, { rating: "interested", comment: "雲の話を増やす" });
    await react(null, wish("短いほうがいい"));
    await react(1, wish("図がほしい"), { inputMethod: "voice" });

    const onFirst = {
      latestRating: "interested" as const,
      feedback: [
        {
          id: 1,
          rating: "interested" as const,
          comment: "雲の話を増やす",
          inputMethod: "text" as const,
          createdAt: "2026-12-24T12:00:00.000Z",
        },
        {
          id: 3,
          rating: null,
          comment: "図がほしい",
          inputMethod: "voice" as const,
          createdAt: "2026-12-24T12:02:00.000Z",
        },
      ],
    };
    const { articles } = await actions.getLibrary({});
    expect(
      articles.map(({ title, latestRating, feedback }) => ({
        title,
        latestRating,
        feedback,
      })),
    ).toEqual([
      { title: "記事2", latestRating: null, feedback: [] },
      { title: "記事1", ...onFirst },
    ]);
    expect((await actions.getArticle({ id: 1 })).article).toMatchObject(
      onFirst,
    );
  });

  test("好みが変わったら、新しいほうを、いまの好みとして返す", async () => {
    await shelve(1, "空");
    await react(1, liked);
    await react(1, disliked);
    await react(1, wish("もう少し短く"));
    const { articles } = await actions.getLibrary({});
    expect(articles[0]?.latestRating).toBe("not_interested");
  });

  test("新しい順に返す。図書館全体への反応は、題と分類で分かる", async () => {
    await shelve(1, "空");
    await actions.saveProfile({ interests: "空と海の話" });
    await react(1, { rating: "interested", comment: "雲の話を増やす" });
    await react(null, wish("短いほうがいい"), { inputMethod: "voice" });

    const { items, profile } = await actions.getFeedback({});
    expect(items).toEqual([
      {
        id: 2,
        articleId: null,
        articleTitle: "図書館全体への反応",
        category: "図書館全体",
        sourceUrl: "",
        rating: null,
        comment: "短いほうがいい",
        inputMethod: "voice",
        createdAt: "2026-12-24T12:01:00.000Z",
      },
      {
        id: 1,
        articleId: 1,
        articleTitle: "記事1",
        category: "空",
        sourceUrl: "https://example.com/1",
        rating: "interested",
        comment: "雲の話を増やす",
        inputMethod: "text",
        createdAt: "2026-12-24T12:00:00.000Z",
      },
    ]);
    expect(profile).toMatchObject({ interests: "空と海の話" });
  });

  test("数は、返しきれなかった古いものも入れて、分類ごとにも数える", async () => {
    await shelve(1, "空");
    await shelve(2, "海");
    await shelve(3, "空");
    await react(1, liked);
    await react(3, { rating: "not_interested", comment: "長い" });
    await react(2, liked);
    await react(null, wish("短いほうがいい"));
    await react(1, wish("図がほしい"));

    const { items, summary } = await actions.getFeedback({ limit: 1 });
    expect(items).toMatchObject([{ comment: "図がほしい" }]);
    expect(summary).toEqual({
      total: 5,
      interested: 2,
      notInterested: 1,
      comments: 3,
      byCategory: [
        { category: "空", total: 3, interested: 1, notInterested: 1 },
        { category: "図書館全体", total: 1, interested: 0, notInterested: 0 },
        { category: "海", total: 1, interested: 1, notInterested: 0 },
      ],
    });
  });

  test("まだ1件も無ければ、0件と返す", async () => {
    expect(await actions.getFeedback({})).toEqual({
      items: [],
      summary: {
        total: 0,
        interested: 0,
        notInterested: 0,
        comments: 0,
        byCategory: [],
      },
      profile: null,
    });
  });

  test("返す数は、言われなければ50件まで", async () => {
    for (let number = 1; number <= 51; number += 1) {
      await react(null, wish(`${number}件目`));
    }
    const { items } = await actions.getFeedback({});
    expect(items).toHaveLength(50);
    expect(items[0]?.comment).toBe("51件目");
    expect((await actions.getFeedback({ limit: 200 })).items).toHaveLength(51);
  });
});

test("記事を集めてもらうときに、新しい反応を30件まで渡す", async () => {
  await actions.collectNews({});
  expect(asked[0]?.feedback).toEqual([]);

  await shelve(1, "空");
  for (let number = 1; number <= 30; number += 1) {
    await react(null, wish(`${number}件目`));
  }
  await react(1, { rating: "interested", comment: "雲の話を増やす" });
  await actions.collectNews({});
  const given = asked[1]?.feedback ?? [];
  expect(given).toHaveLength(30);
  expect(given[0]).toMatchObject({
    articleTitle: "記事1",
    category: "空",
    rating: "interested",
    comment: "雲の話を増やす",
  });
  expect(given.at(-1)?.comment).toBe("2件目");
});
