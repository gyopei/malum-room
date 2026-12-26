import type { Page } from "@playwright/test";
import { expect, test } from "./room";

/** 試験の中から動かす、ブラウザの聞き取り。本物のマイクの代わりに置く。 */
interface Microphone {
  isListening: boolean;
  /** 聞き取った結果を届ける。終えた後に届くこともある */
  hear: (results: string[]) => void;
  /** 終える。聞き取れなかったなら、そのわけを添える */
  end: (error?: string) => void;
}

async function placeMicrophone(page: Page) {
  await page.addInitScript(() => {
    class Recognition implements Microphone {
      isListening = false;
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        this.isListening = true;
        Object.assign(globalThis, { microphone: this });
      }
      stop() {
        this.isListening = false;
      }
      abort() {
        this.stop();
      }
      hear(results: string[]) {
        this.onresult?.({
          results: results.map((transcript) => [{ transcript }]),
        });
      }
      end(error?: string) {
        this.stop();
        if (error) this.onerror?.({ error });
        this.onend?.();
      }
    }
    Object.assign(globalThis, { SpeechRecognition: Recognition });
  });
  const used = () =>
    page.evaluateHandle(
      () => (globalThis as unknown as { microphone: Microphone }).microphone,
    );
  return {
    hear: async (...results: string[]) => {
      await (
        await used()
      ).evaluate((it, given) => {
        it.hear(given);
      }, results);
    },
    end: async (error?: string) => {
      await (
        await used()
      ).evaluate((it, given) => {
        it.end(given);
      }, error);
    },
    isListening: async () =>
      (await used()).evaluate(({ isListening }) => isListening),
  };
}

async function openChat(page: Page, url: string) {
  await page.goto(url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await page.getByRole("button", { name: "みほんに話しかける" }).click();
  const chat = page.getByRole("dialog", { name: "みほんとの会話" });
  await expect(chat.getByRole("log")).toHaveText(/感想でも質問でも/);
  return {
    chat,
    log: chat.getByRole("log"),
    message: chat.getByRole("textbox", { name: "みほんへのメッセージ" }),
    send: chat.getByRole("button", { name: "送る" }),
    start: chat.getByRole("button", { name: "音声で入力する" }),
    finish: chat.getByRole("button", { name: "音声入力を終える" }),
    note: chat.getByRole("status"),
    alert: chat.getByRole("alert"),
  };
}

test("声で言ったことが、書きかけの文に続いて欄に入る。直してから自分で送ると、声で言った反応として残る", async ({
  page,
  room,
}) => {
  const microphone = await placeMicrophone(page);
  const { log, message, send, start, finish, note } = await openChat(
    page,
    room.url,
  );
  await message.fill("この棚は好き ");
  await start.click();
  await expect(note).toHaveText(
    "聞いています。話し終えたらマイクをもう一度押し、確かめてから送ってください",
  );
  await microphone.hear("もっと");
  await expect(message).toHaveValue("この棚は好き もっと");
  await microphone.hear("もっと本を", "増やし");
  await finish.click();
  await expect(note).toBeHidden();
  expect(await microphone.isListening()).toBe(false);
  // 最後の言葉は、終えた後に届く
  await microphone.hear("もっと本を", "増やして");
  await expect(message).toHaveValue("この棚は好き もっと本を増やして");
  await expect(log).not.toContainText("もっと");

  await message.press("End");
  await message.pressSequentially("ね");
  await send.click();
  await expect(log).toContainText("記録しました");
  await expect(message).toHaveValue("");
  await message.fill("字も好き");
  await send.click();
  await expect(log.getByText("記録しました")).toHaveCount(2);

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "関心プロファイル" }).click();
  const newest = page.getByRole("list", { name: "新しい反応" });
  await expect(newest.getByRole("listitem")).toHaveText([
    /\d{2}図書館全体への反応字も好き$/,
    /音声図書館全体への反応この棚は好き もっと本を増やしてね$/,
  ]);
});

test("聞いている途中で、手で直すか、送るか、会話を閉じると、聞くのをやめる。後から届いた言葉で書き換えない", async ({
  page,
  room,
}) => {
  const microphone = await placeMicrophone(page);
  const { log, message, start, note } = await openChat(page, room.url);
  await start.click();
  await microphone.hear("空の話");
  await expect(message).toHaveValue("空の話");
  await message.fill("海の話が好き");
  await expect(note).toBeHidden();
  expect(await microphone.isListening()).toBe(false);
  await microphone.hear("空の話を増やして");
  await expect(message).toHaveValue("海の話が好き");

  await start.click();
  await microphone.hear("です");
  await expect(message).toHaveValue("海の話が好き です");
  await message.press("Enter");
  await microphone.hear("ですよね");
  await expect(log).toContainText("自分: 海の話が好き です");
  await expect(message).toHaveValue("");
  await expect(note).toBeHidden();

  await start.click();
  expect(await microphone.isListening()).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => microphone.isListening()).toBe(false);
});

test("送れなければ、次の文を聞いている途中でも、欄に戻す。声で言った文は、もう一度送っても、声で言った反応として残る", async ({
  page,
  room,
}) => {
  const microphone = await placeMicrophone(page);
  const { alert, message, send, start, note } = await openChat(page, room.url);
  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/sendChatMessage", async (route) => {
    await answer.promise;
    await route.abort();
  });
  await message.fill("字も好き");
  await send.click();
  await start.click();
  await microphone.hear("続き");
  answer.resolve();
  await expect(alert).toHaveText(/もう一度送ってください$/);
  await expect(note).toBeHidden();
  await microphone.hear("続きの話");
  await expect(message).toHaveValue("字も好き\n続き");

  await message.fill("");
  await start.click();
  await microphone.hear("本が好き");
  await send.click();
  await expect(message).toHaveValue("本が好き");

  await page.unrouteAll();
  await send.click();
  await expect(page.getByText("記録しました")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "関心プロファイル" }).click();
  await expect(page.getByRole("list", { name: "新しい反応" })).toContainText(
    "音声図書館全体への反応本が好き",
  );
});

test("マイクを使えないときと、聞き取れないときは、どうすればよいかを伝える。黙っていただけなら、何も言わずに終わる", async ({
  page,
  room,
}) => {
  const microphone = await placeMicrophone(page);
  const { alert, start, finish, note } = await openChat(page, room.url);
  await start.click();
  await microphone.end("not-allowed");
  await expect(alert).toHaveText(
    "マイクを使えません。端末かブラウザの設定で許してから、もう一度押してください",
  );
  await start.click();
  await expect(alert).toBeHidden();
  await microphone.end("network");
  await expect(alert).toHaveText(
    "うまく聞き取れませんでした。もう一度マイクを押してください",
  );
  await start.click();
  await expect(finish).toBeVisible();
  await microphone.end("no-speech");
  await expect(note).toBeHidden();
  await expect(alert).toBeHidden();
  await start.click();
  await microphone.end();
  await expect(start).toBeVisible();
});

test("声を使えない端末では、マイクを出さずに、文字で書いてもらう", async ({
  page,
  room,
}) => {
  await page.addInitScript(() => {
    Object.assign(globalThis, {
      SpeechRecognition: undefined,
      webkitSpeechRecognition: undefined,
    });
  });
  const { chat, message, start } = await openChat(page, room.url);
  await expect(chat).toContainText(
    "この端末では声を使えません。文字で書いてください",
  );
  await expect(start).toBeHidden();
  await expect(message).toBeEditable();
});
