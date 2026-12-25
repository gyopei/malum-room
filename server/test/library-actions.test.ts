import { beforeEach, describe, expect, test } from "bun:test";
import { type ActionRequest, InvalidRequest } from "../../contract/actions";
import { createRoomActions } from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

const start = new Date("2026-12-24T21:00:00+09:00");
const startsAt = "2026-12-24T12:00:00.000Z";
const longBody = "あ".repeat(600);

let now: Date;
let actions: ReturnType<typeof createRoomActions>;

beforeEach(async () => {
  now = start;
  const db = await openDatabase();
  actions = createRoomActions(hostWith({ db, now: () => now }));
});

/** 要るものだけを入れた記事。番号が同じなら、出典も同じ。 */
function article(number: number, more: object = {}) {
  return {
    title: `記事${number}`,
    summary: `要約${number}`,
    sourceUrl: `https://example.com/${number}`,
    ...more,
  };
}

/** 1分ずつ間を空けて、番号の順に並べる。 */
async function shelve(...numbers: number[]) {
  for (const number of numbers) {
    await actions.addArticle(article(number));
    wait();
  }
}

function wait() {
  now = new Date(now.getTime() + 60 * 1000);
}

async function shelf(request: ActionRequest<"getLibrary"> = {}) {
  const { articles } = await actions.getLibrary(request);
  return articles.map(({ title }) => title);
}

async function read(id: number) {
  return (await actions.getArticle({ id })).article;
}

describe("棚", () => {
  test("読んでいない記事が上、読んだ記事が下。どちらも新しく並んだ順", async () => {
    await shelve(1, 2, 3, 4);
    await actions.markRead({ id: 4, read: true });
    wait();
    await actions.markRead({ id: 2, read: true });
    expect(await shelf()).toEqual(["記事3", "記事1", "記事4", "記事2"]);

    await actions.markRead({ id: 4, read: false });
    expect(await shelf()).toEqual(["記事4", "記事3", "記事1", "記事2"]);
  });

  test("返す数は、言われなければ100件まで", async () => {
    await shelve(...Array.from({ length: 101 }, (_, index) => index + 1));
    expect(await shelf()).toHaveLength(100);
    expect(await shelf({ limit: 200 })).toHaveLength(101);
    expect(await shelf({ limit: 1 })).toEqual(["記事101"]);
  });

  test("一覧に本文は付けず、1件ずつ取るときに付ける", async () => {
    await actions.addArticle(
      article(1, {
        body: longBody,
        whyItMatters: "大事な理由",
        category: "読みもの",
        sourceName: "見本新聞",
        publishedAt: "2026-12-01",
      }),
    );
    wait();
    await actions.markRead({ id: 1, read: true });

    const listed = {
      id: 1,
      title: "記事1",
      summary: "要約1",
      bodyKind: "digest" as const,
      whyItMatters: "大事な理由",
      category: "読みもの",
      sourceName: "見本新聞",
      sourceUrl: "https://example.com/1",
      publishedAt: "2026-12-01",
      origin: "manual" as const,
      collectedAt: startsAt,
      readAt: "2026-12-24T12:01:00.000Z",
      latestRating: null,
      feedback: [],
    };
    expect((await actions.getLibrary({})).articles).toEqual([listed]);
    expect(await read(1)).toEqual({ ...listed, body: longBody });
    expect(await read(9)).toBeNull();
  });
});

describe("記事を並べる", () => {
  test("題と要約と出典があれば並ぶ。ほかは空のままにする", async () => {
    expect(await actions.addArticle(article(1))).toEqual({
      id: 1,
      added: true,
      updated: false,
    });
    expect(await read(1)).toMatchObject({
      body: null,
      bodyKind: null,
      whyItMatters: "",
      category: "その他",
      sourceName: "",
      publishedAt: null,
      readAt: null,
    });
  });

  test("同じ出典の記事は、増やさずに書き換える。読んだかどうかと、渡されなかったものは残る", async () => {
    const first = {
      body: longBody,
      whyItMatters: "大事な理由",
      sourceName: "見本新聞",
      publishedAt: "2026-12-01",
    };
    await actions.addArticle(article(1, first));
    await actions.markRead({ id: 1, read: true });
    wait();

    const newer = { title: "新しい題", summary: "新しい要約" };
    expect(await actions.addArticle(article(1, newer))).toEqual({
      id: 1,
      added: false,
      updated: true,
    });
    expect(await shelf()).toEqual(["新しい題"]);
    expect(await read(1)).toMatchObject({
      ...first,
      ...newer,
      bodyKind: "digest",
      collectedAt: startsAt,
      readAt: startsAt,
    });

    const all = {
      body: "短い案内",
      whyItMatters: "別の理由",
      sourceName: "となり新聞",
      publishedAt: "2026-12-02",
    };
    await actions.addArticle(article(1, all));
    expect(await read(1)).toMatchObject({ ...all, bodyKind: "guide" });
  });

  test("同じ出典の記事を同時に頼まれても、2件にはならない", async () => {
    await Promise.allSettled([
      actions.addArticle(article(1)),
      actions.addArticle(article(1)),
    ]);
    expect(await shelf()).toEqual(["記事1"]);
  });

  test("本文の種類は、言われなければ長さで決める。600字から詳しい訳、それより短ければ案内", async () => {
    await actions.addArticle(article(1, { body: "あ".repeat(600) }));
    await actions.addArticle(article(2, { body: "あ".repeat(599) }));
    await actions.addArticle(article(3, { body: " \n " }));
    expect(await read(1)).toMatchObject({ bodyKind: "digest" });
    expect(await read(2)).toMatchObject({ bodyKind: "guide" });
    expect(await read(3)).toMatchObject({ body: null, bodyKind: null });
  });

  test.each([
    ["短すぎる詳しい訳", { body: "あ".repeat(599), bodyKind: "digest" }],
    ["長すぎる案内", { body: "あ".repeat(2001), bodyKind: "guide" }],
    ["開くと何かが動く出典", { sourceUrl: "javascript:alert(1)" }],
    ["題が空の記事", { title: " " }],
  ])("%sは断り、棚に並べない", async (_, wrong) => {
    const answer: unknown = await actions
      .addArticle(article(1, wrong))
      .catch((error: unknown) => error);
    expect(answer).toBeInstanceOf(InvalidRequest);
    expect(await shelf()).toEqual([]);
  });

  test("案内は2000字まで並べられる", async () => {
    await actions.addArticle(
      article(1, { body: "あ".repeat(2000), bodyKind: "guide" }),
    );
    expect(await read(1)).toMatchObject({ bodyKind: "guide" });
  });
});

describe("記事を棚から外す", () => {
  test("外した記事は、棚からも、1件ずつ取るときも無くなる。ほかの記事は残る", async () => {
    await shelve(1, 2, 3);
    expect(await actions.deleteArticle({ id: 2 })).toEqual({ ok: true });
    expect(await shelf()).toEqual(["記事3", "記事1"]);
    expect(await read(2)).toBeNull();
  });

  test("外した記事をもう一度並べると、読んでいない新しい記事になる", async () => {
    await shelve(1);
    await actions.markRead({ id: 1, read: true });
    await actions.deleteArticle({ id: 1 });

    expect(await actions.addArticle(article(1))).toEqual({
      id: 2,
      added: true,
      updated: false,
    });
    expect(await read(2)).toMatchObject({ readAt: null });
  });
});

describe("関心プロファイル", () => {
  const savedProfile = async () => (await actions.getLibrary({})).profile;

  test("書くまでは無い。保存すると、棚と一緒に返る", async () => {
    expect(await savedProfile()).toBeNull();

    const profile = { interests: "空と海の話", avoid: "怖い話" };
    const saved = { ...profile, updatedAt: startsAt };
    expect(await actions.saveProfile(profile)).toEqual({ profile: saved });
    expect(await savedProfile()).toEqual(saved);
  });

  test("書き直すと、前のものと入れ替わる。前後の空白は残さない", async () => {
    await actions.saveProfile({ interests: "空と海の話" });
    expect(await savedProfile()).toMatchObject({ avoid: "" });

    wait();
    await actions.saveProfile({ interests: " 星の話\n", avoid: " 怖い話 " });
    expect(await savedProfile()).toEqual({
      interests: "星の話",
      avoid: "怖い話",
      updatedAt: "2026-12-24T12:01:00.000Z",
    });
  });

  test("集めるものが空なら断り、前のものを残す", async () => {
    await actions.saveProfile({ interests: "空と海の話" });
    const answer: unknown = await actions
      .saveProfile({ interests: " \n " })
      .catch((error: unknown) => error);
    expect(answer).toBeInstanceOf(InvalidRequest);
    expect(await savedProfile()).toMatchObject({ interests: "空と海の話" });
  });
});
