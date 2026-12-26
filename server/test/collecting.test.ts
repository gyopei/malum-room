import { beforeEach, describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { InvalidRequest } from "../../contract/actions";
import type { CollectStatus, Section } from "../../contract/library";
import {
  createRoomActions,
  type CollectRequest,
  type NewsCollector,
} from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

/** 頼まれたことを書き留めるだけの集め役。記事は、テストが届ける。 */
class TestCollector implements NewsCollector {
  asked: CollectRequest[] = [];
  isAway = false;
  private current: CollectStatus = { running: false, error: null, asOf: null };

  status = () => Promise.resolve(this.current);

  start = (request: CollectRequest) => {
    if (this.isAway) {
      this.current = { ...this.current, error: "頼めなかった" };
      return Promise.reject(new Error("留守"));
    }
    this.asked.push(request);
    this.current = { ...this.current, running: true, error: null };
    return this.status();
  };

  finish = async (save: () => Promise<void>) => {
    const error = await save().then(
      () => null,
      () => "並べられなかった",
    );
    const asOf = error ? this.current.asOf : now.toISOString();
    this.current = { running: false, error, asOf };
    return this.current;
  };
}

const guide = "日本語の記事の、短い案内";
let now: Date;
let db: LibSQLDatabase;
let collector: TestCollector;
let actions: ReturnType<typeof createRoomActions>;

beforeEach(async () => {
  now = new Date("2026-12-24T21:00:00+09:00");
  db = await openDatabase();
  collector = new TestCollector();
  actions = createRoomActions(hostWith({ db, collector, now: () => now }));
});

/** 集まった記事。番号が同じなら、出典も同じ。 */
function collected(number: number, more: object = {}) {
  return {
    title: `記事${number}`,
    summary: `要約${number}`,
    sections: [{ text: guide }],
    bodyKind: "guide" as const,
    sourceUrl: `https://example.com/${number}`,
    ...more,
  };
}

const deliver = (...numbers: number[]) =>
  actions.saveCollectedArticles({
    articles: numbers.map((number) => collected(number)),
  });

async function shelf() {
  const { articles } = await actions.getLibrary({});
  return articles.map(({ title }) => title);
}

describe("記事を集めてもらう", () => {
  test("関心と、棚にある記事と、今日あと何件かを渡す。終わるのは待たない", async () => {
    await actions.addArticle(collected(1));
    await actions.saveProfile({ interests: "空と海の話", avoid: "怖い話" });
    await deliver(2);

    const status = { running: true, error: null, asOf: now.toISOString() };
    expect(await actions.collectNews({})).toEqual({
      started: true,
      capped: false,
      status,
    });
    expect((await actions.getLibrary({})).status).toEqual(status);
    expect(collector.asked).toMatchObject([
      {
        profile: { interests: "空と海の話", avoid: "怖い話" },
        shelved: [{ title: "記事2" }, { title: "記事1" }],
        max: 2,
      },
    ]);
  });

  test("今日の分がもう並んでいれば、頼まない。日本の日付が変わると、また頼める", async () => {
    now = new Date("2026-12-24T23:59:59+09:00");
    await deliver(1, 2, 3);
    expect(await actions.collectNews({})).toMatchObject({
      started: false,
      capped: true,
    });
    expect(collector.asked).toEqual([]);

    now = new Date("2026-12-25T00:00:00+09:00");
    expect(await actions.collectNews({})).toMatchObject({ started: true });
    expect(collector.asked).toMatchObject([{ profile: null, max: 3 }]);
  });

  test("頼めなければ、始められなかったと返す", async () => {
    collector.isAway = true;
    expect(await actions.collectNews({})).toMatchObject({
      started: false,
      capped: false,
      status: { running: false, error: "頼めなかった" },
    });
  });
});

describe("集まった記事を並べる", () => {
  test("先に渡されたものから、1日に3件まで。持ち込んだ記事は数えない", async () => {
    await actions.addArticle(collected(9));
    expect(await deliver(1, 2)).toMatchObject({ added: 2 });
    expect(await deliver(3, 4)).toEqual({
      added: 1,
      status: { running: false, error: null, asOf: now.toISOString() },
    });
    expect(await shelf()).toEqual(["記事3", "記事2", "記事1", "記事9"]);
    expect((await actions.getArticle({ id: 2 })).article).toMatchObject({
      body: guide,
      bodyKind: "guide",
      origin: "collect",
      collectedAt: now.toISOString(),
      readAt: null,
    });
  });

  test("棚にある出典の記事と、決まりに合わない記事は飛ばして、残りを並べる", async () => {
    await actions.addArticle(collected(1, { title: "前からある記事" }));
    const { added } = await actions.saveCollectedArticles({
      articles: [
        collected(1),
        collected(2, { bodyKind: "digest" }),
        collected(3, { sourceUrl: "ftp://example.com/3" }),
        collected(4),
      ],
    });
    expect(added).toBe(1);
    expect(await shelf()).toEqual(["記事4", "前からある記事"]);
  });

  const bodyOf = async (sections: Section[]) => {
    await actions.saveCollectedArticles({
      articles: [collected(1, { sections })],
    });
    return (await actions.getArticle({ id: 1 })).article?.body;
  };

  test("本文は、見出しと文を別の欄で受け取り、空行で分けてつなぐ", async () => {
    const sections = [
      { heading: null, text: "はじめの文" },
      { heading: "1つ目", text: "文\n\n- 箇条書き" },
      { heading: "2つ目", text: "続きの文" },
    ];
    expect(await bodyOf(sections)).toBe(
      "はじめの文\n\n## 1つ目\n\n文\n\n- 箇条書き\n\n## 2つ目\n\n続きの文",
    );
  });

  test("見出しの欄に印や改行が入っていても、1行の見出しになる。空の見出しは無いものとする", async () => {
    const sections = [
      { heading: "### 長い\n見出し", text: "文" },
      { heading: " ", text: "続きの文" },
    ];
    expect(await bodyOf(sections)).toBe("## 長い 見出し\n\n文\n\n続きの文");
  });

  test("本文が空の記事は飛ばす", async () => {
    expect(await bodyOf([])).toBeUndefined();
    expect(await bodyOf([{ heading: null, text: " " }])).toBeUndefined();
  });

  test("1件も無くても、集め終えたことにする", async () => {
    await actions.collectNews({});
    expect(await deliver()).toMatchObject({
      added: 0,
      status: { running: false, error: null, asOf: now.toISOString() },
    });
  });

  test("1度に受け取るのは6件まで", async () => {
    const answer: unknown = await deliver(1, 2, 3, 4, 5, 6, 7).catch(
      (error: unknown) => error,
    );
    expect(answer).toBeInstanceOf(InvalidRequest);
  });

  test("並べられなければ、集め役に失敗を伝える", async () => {
    await db.run(sql`DROP TABLE library_articles`);
    expect(await deliver(1)).toMatchObject({
      added: 0,
      status: { running: false, error: "並べられなかった" },
    });
  });
});
