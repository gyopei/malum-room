import { beforeEach, describe, expect, test } from "bun:test";
import { InvalidRequest } from "../../contract/actions";
import { createRoomActions } from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

let now: Date;
let actions: ReturnType<typeof createRoomActions>;

beforeEach(async () => {
  now = new Date("2026-12-24T21:00:00+09:00");
  actions = createRoomActions(
    hostWith({
      db: await openDatabase(),
      now: () => now,
      collector: {
        status: () =>
          Promise.resolve({ running: false, error: null, asOf: null }),
        start: () => Promise.reject(new Error("頼まない")),
        finish: async (save) => {
          await save();
          return { running: false, error: null, asOf: now.toISOString() };
        },
      },
    }),
  );
});

function passMinutes(minutes: number) {
  now = new Date(now.getTime() + minutes * 60 * 1000);
}

async function list() {
  return (await actions.getNotifications({})).notifications;
}

describe("通知を届ける", () => {
  test("新しい順に返す。届いたときは、まだ読んでいない", async () => {
    await actions.addNotification({
      title: " 灯台の見学会 ",
      body: "来月の1日から",
      source: "見本新聞",
      url: "https://example.com/tour",
    });
    passMinutes(1);
    expect(await actions.addNotification({ title: "題だけ" })).toEqual({
      id: 2,
    });

    expect(await list()).toEqual([
      {
        id: 2,
        title: "題だけ",
        body: null,
        source: null,
        url: null,
        readAt: null,
        createdAt: "2026-12-24T12:01:00.000Z",
      },
      {
        id: 1,
        title: "灯台の見学会",
        body: "来月の1日から",
        source: "見本新聞",
        url: "https://example.com/tour",
        readAt: null,
        createdAt: "2026-12-24T12:00:00.000Z",
      },
    ]);
  });

  test("返すのは、新しいものから50件まで", async () => {
    for (let number = 1; number <= 51; number += 1) {
      await actions.addNotification({ title: `${number}件目` });
    }
    const titles = (await list()).map(({ title }) => title);
    expect(titles).toHaveLength(50);
    expect(titles[0]).toBe("51件目");
  });

  test.each([
    ["題が空", { title: " " }],
    ["題が長い", { title: "あ".repeat(121) }],
    ["本文が長い", { title: "題", body: "あ".repeat(1001) }],
    ["開くと何かが動く URL", { title: "題", url: "javascript:alert(1)" }],
  ])("%sなら断る", (_, given) => {
    expect(actions.addNotification(given)).rejects.toThrow(InvalidRequest);
  });
});

describe("届いた通知", () => {
  beforeEach(async () => {
    for (const title of ["1件目", "2件目", "3件目"]) {
      await actions.addNotification({ title });
    }
    passMinutes(1);
  });

  const readTimes = async () => (await list()).map(({ readAt }) => readAt);

  test("1件だけ、読んだことにできる", async () => {
    await actions.markNotificationRead({ id: 2 });
    expect(await readTimes()).toEqual([null, "2026-12-24T12:01:00.000Z", null]);
  });

  test("まとめて読んだことにしても、先に読んだ時刻は変わらない", async () => {
    await actions.markNotificationRead({ id: 2 });
    passMinutes(1);
    await actions.markAllNotificationsRead({});
    expect(await readTimes()).toEqual([
      "2026-12-24T12:02:00.000Z",
      "2026-12-24T12:01:00.000Z",
      "2026-12-24T12:02:00.000Z",
    ]);
  });

  test("1件だけ消せる", async () => {
    await actions.deleteNotification({ id: 2 });
    expect((await list()).map(({ title }) => title)).toEqual([
      "3件目",
      "1件目",
    ]);
  });
});

describe("記事が並んだことの通知", () => {
  const article = (number: number) => ({
    title: `記事${number}`,
    summary: "要約",
    sections: [{ text: "日本語の記事の、短い案内" }],
    bodyKind: "guide" as const,
    sourceUrl: `https://example.com/${number}`,
  });
  const unread = async () =>
    (await list()).filter(({ readAt }) => !readAt).map(({ title }) => title);

  test("何冊かと、その題が届く。1冊も並ばなければ届かない", async () => {
    await actions.saveCollectedArticles({ articles: [] });
    expect(await list()).toEqual([]);

    const articles = [article(1), article(1), article(2)];
    await actions.saveCollectedArticles({ articles });
    expect(await list()).toMatchObject([
      {
        title: "図書館に新しい記事が2冊",
        body: "記事1 / 記事2",
        source: "図書館",
        url: null,
        createdAt: "2026-12-24T12:00:00.000Z",
      },
    ]);
  });

  test("記事を全部読むと、読んだことになる。ほかから届いた通知は、そのまま残る", async () => {
    await actions.addNotification({ title: "ほかの知らせ", source: "見本" });
    await actions.addNotification({ title: "どこからか分からない知らせ" });
    const others = ["どこからか分からない知らせ", "ほかの知らせ"];
    await actions.saveCollectedArticles({ articles: [article(1), article(2)] });

    await actions.markRead({ id: 1, read: true });
    expect(await unread()).toEqual(["図書館に新しい記事が2冊", ...others]);
    await actions.markRead({ id: 1, read: false });
    await actions.markRead({ id: 2, read: true });
    expect(await unread()).toEqual(["図書館に新しい記事が2冊", ...others]);
    await actions.markRead({ id: 1, read: true });
    expect(await unread()).toEqual(others);
  });

  test("最後の読んでいない記事を棚から外しても、読んだことになる", async () => {
    await actions.saveCollectedArticles({ articles: [article(1), article(2)] });
    await actions.markRead({ id: 1, read: true });
    await actions.deleteArticle({ id: 2 });
    expect(await unread()).toEqual([]);
  });

  test("先に読んだ通知の時刻は変わらない", async () => {
    await actions.saveCollectedArticles({ articles: [article(1)] });
    await actions.markAllNotificationsRead({});
    passMinutes(1);
    await actions.markRead({ id: 1, read: true });
    expect((await list())[0]?.readAt).toBe("2026-12-24T12:00:00.000Z");
  });
});
