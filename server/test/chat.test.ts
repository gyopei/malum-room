import { beforeEach, describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { InvalidRequest } from "../../contract/actions";
import {
  createRoomActions,
  type Feedback,
  type SpokenTo,
} from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

const at = "2026-12-24T12:00:00.000Z";

let db: LibSQLDatabase;
let actions: ReturnType<typeof createRoomActions>;
/** キャラクターに渡されたこと。 */
let spokenTo: SpokenTo[];
/** 次の返事に付ける感想。 */
let feedback: Feedback | null;
/** 返事を考えている間に起きること。 */
let whileThinking: () => Promise<unknown>;

beforeEach(async () => {
  db = await openDatabase();
  spokenTo = [];
  feedback = null;
  whileThinking = () => Promise.resolve();
  actions = createRoomActions(
    hostWith({
      db,
      now: () => new Date(at),
      writeReply: async (given) => {
        spokenTo.push(given);
        await whileThinking();
        return { text: `${given.message}、と聞いた`, feedback };
      },
    }),
  );
});

/** 番号が同じなら、出典も同じ記事。 */
function shelve(number: number) {
  return actions.addArticle({
    title: `記事${number}`,
    summary: `要約${number}`,
    body: `本文${number}`,
    sourceUrl: `https://example.com/${number}`,
  });
}

async function texts(articleId: number | null) {
  const { messages } = await actions.getChat({ articleId });
  return messages.map(({ role, text }) => `${role}: ${text}`);
}

/** 話しかけて、断られた理由を受け取る。 */
function refusal(articleId: number | null, message = "話") {
  return actions
    .sendChatMessage({ articleId, message })
    .catch((error: unknown) => error);
}

const feedbackRows = () =>
  db.all(
    sql`select article_id, rating, comment, input_method from library_feedback`,
  );

describe("キャラクターと話す", () => {
  test("言ったことと返事が、古い順に残る。会話は、記事ごとと、図書館全体で分かれる", async () => {
    await shelve(1);
    await shelve(2);
    const { sent, reply } = await actions.sendChatMessage({
      articleId: 1,
      message: " よかった ",
    });
    const common = { recorded: false, createdAt: at };
    expect(sent).toEqual({ id: 1, role: "user", text: "よかった", ...common });
    expect(reply).toEqual({
      id: 2,
      role: "character",
      text: "よかった、と聞いた",
      ...common,
    });

    await actions.sendChatMessage({ articleId: 1, message: "続き" });
    await actions.sendChatMessage({ message: "棚の話" });
    expect(await texts(1)).toEqual([
      "user: よかった",
      "character: よかった、と聞いた",
      "user: 続き",
      "character: 続き、と聞いた",
    ]);
    expect(await texts(null)).toEqual([
      "user: 棚の話",
      "character: 棚の話、と聞いた",
    ]);
    expect(await texts(2)).toEqual([]);
  });

  test("返事を考えるために、開いている記事の本文と、棚と、前の会話と、関心を渡す", async () => {
    await actions.sendChatMessage({ message: "まだ何も無い" });
    expect(spokenTo[0]).toEqual({
      message: "まだ何も無い",
      article: null,
      shelved: [],
      history: [],
      profile: null,
    });

    await shelve(1);
    await shelve(2);
    await actions.saveProfile({ interests: "空と海の話", avoid: "怖い話" });
    await actions.sendChatMessage({ articleId: 1, message: "1つ目" });
    await actions.sendChatMessage({ articleId: 1, message: "2つ目" });
    expect(spokenTo[2]).toMatchObject({
      message: "2つ目",
      article: { title: "記事1", body: "本文1" },
      shelved: [{ title: "記事2" }, { title: "記事1" }],
      history: [{ text: "1つ目" }, { text: "1つ目、と聞いた" }],
      profile: { interests: "空と海の話", avoid: "怖い話" },
    });
  });

  test("感想だけを、言った方法と一緒に記録し、返事に印を付ける", async () => {
    await shelve(1);
    await actions.sendChatMessage({ articleId: 1, message: "これは何の話？" });
    expect(await feedbackRows()).toEqual([]);

    feedback = { rating: "interested", comment: "空の話を増やす" };
    const { sent, reply } = await actions.sendChatMessage({
      articleId: 1,
      message: "空の話がもっと読みたい",
    });
    expect([sent.recorded, reply.recorded]).toEqual([false, true]);
    feedback = { rating: null, comment: "短いほうがいい" };
    await actions.sendChatMessage({ message: "短く", inputMethod: "voice" });

    expect(await feedbackRows()).toEqual([
      {
        article_id: 1,
        rating: "interested",
        comment: "空の話を増やす",
        input_method: "text",
      },
      {
        article_id: null,
        rating: null,
        comment: "短いほうがいい",
        input_method: "voice",
      },
    ]);
  });

  test("返事をもらえなければ、何も残さない", async () => {
    feedback = { rating: "interested", comment: "残らない" };
    whileThinking = () => Promise.reject(new Error("眠っている"));
    expect(await refusal(null)).toEqual(new Error("眠っている"));
    expect(await texts(null)).toEqual([]);
    expect(await feedbackRows()).toEqual([]);
  });

  test("棚に無い記事の話は断る。返事を待つ間に外された記事の会話も残さない", async () => {
    expect(await refusal(1)).toBeInstanceOf(InvalidRequest);
    expect(spokenTo).toEqual([]);

    await shelve(1);
    feedback = { rating: "interested", comment: "残らない" };
    whileThinking = () => actions.deleteArticle({ id: 1 });
    expect(await refusal(1)).toBeInstanceOf(InvalidRequest);
    expect(await texts(1)).toEqual([]);
    expect(await feedbackRows()).toEqual([]);
  });

  test("空の発言と、2000字を超える発言は断る", async () => {
    for (const message of [" ", "あ".repeat(2001)]) {
      expect(await refusal(null, message)).toBeInstanceOf(InvalidRequest);
    }
    await actions.sendChatMessage({ message: "あ".repeat(2000) });
    expect(spokenTo).toHaveLength(1);
  });

  test("長くなった会話は、新しいほうから200件を返す", async () => {
    for (let number = 1; number <= 101; number += 1) {
      await actions.sendChatMessage({ message: `${number}回目` });
    }
    const all = await texts(null);
    expect(all).toHaveLength(200);
    expect(all.at(0)).toBe("user: 2回目");
    expect(all.at(-1)).toBe("character: 101回目、と聞いた");
  });
});

test("記事を棚から外すと、その記事の会話と感想だけが消える", async () => {
  await shelve(1);
  await shelve(2);
  feedback = { rating: "not_interested", comment: "合わない" };
  for (const articleId of [1, 2, null]) {
    await actions.sendChatMessage({ articleId, message: "いらない" });
  }

  await actions.deleteArticle({ id: 1 });
  expect((await actions.getArticle({ id: 1 })).article).toBeNull();
  expect(await texts(1)).toEqual([]);
  expect(await texts(2)).toHaveLength(2);
  expect(await texts(null)).toHaveLength(2);
  expect(await feedbackRows()).toMatchObject([
    { article_id: 2 },
    { article_id: null },
  ]);
});
