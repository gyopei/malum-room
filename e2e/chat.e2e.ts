import type { Page } from "@playwright/test";
import { expect, test } from "./room";

const lighthouse = "灯台の光は、なぜ遠くまで届くのか";

async function enterLibrary(page: Page, url: string) {
  await page.goto(url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
}

const openArticle = (page: Page) =>
  page.getByRole("button", { name: new RegExp(lighthouse) }).click();

const talkButton = (page: Page) =>
  page.getByRole("button", { name: "みほんに話しかける" });

function chatOn(page: Page) {
  const chat = page.getByRole("dialog", { name: "みほんとの会話" });
  return {
    chat,
    log: chat.getByRole("log"),
    message: chat.getByRole("textbox", { name: "みほんへのメッセージ" }),
    send: chat.getByRole("button", { name: "送る" }),
    close: chat.getByRole("button", { name: "みほんとの会話を閉じる" }),
  };
}

/** 画面を通さずに、図書館全体の会話を進めておく。 */
async function talkBefore(page: Page, url: string, times: number) {
  for (let number = 1; number <= times; number += 1) {
    const answer = await page.request.post(`${url}actions/sendChatMessage`, {
      data: { message: `${number}回目\n二行目\n三行目` },
    });
    expect(answer.ok()).toBe(true);
  }
}

test("記事の感想を言うと、返事と、記録した印が出る。立ち上げ直しても残り、ほかの記事や図書館全体の会話とは分かれている", async ({
  page,
  room,
}) => {
  await enterLibrary(page, room.url);
  await openArticle(page);
  await talkButton(page).click();
  const { chat, log, message, send, close } = chatOn(page);
  await expect(chat).toContainText(`「${lighthouse}」について`);
  const opener = "みほん: この記事、どうでしたか？ 質問でも大丈夫です";
  await expect(log).toHaveText(opener);
  await expect(send).toBeDisabled();

  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/sendChatMessage", async (route) => {
    await answer.promise;
    await route.continue();
  });
  await message.fill(" 光の話をもっと読みたい ");
  await message.press("Enter");
  await expect(log).toHaveText("自分: 光の話をもっと読みたい考えています");
  await expect(message).toHaveValue("");
  // 待つ間も次を書けるが、送れるのは返事の後
  await message.fill("今も使われている？");
  await expect(send).toBeDisabled();
  await message.press("Enter");
  answer.resolve();
  const recorded =
    "自分: 光の話をもっと読みたいみほん: 覚えておくね。次に集めるときに思い出すよ記録しました";
  await expect(log).toHaveText(recorded);

  await send.click();
  const all = `${recorded}自分: 今も使われている？みほん: 「${lighthouse}」の話だね。わたしは見本だから、決まったことしか言えないんだ`;
  await expect(log).toHaveText(all);

  await room.stop();
  await room.start();
  await enterLibrary(page, room.url);
  await page.getByRole("button", { name: "関心プロファイル" }).click();
  await talkButton(page).click();
  await expect(chat).toContainText("図書館について");
  await expect(log).toHaveText("みほん: 感想でも質問でも、どうぞ");
  await page.keyboard.press("Escape");
  await expect(chat).toBeHidden();
  await expect(talkButton(page)).toBeFocused();

  await page.getByRole("button", { name: "棚に戻る" }).click();
  await openArticle(page);
  await talkButton(page).click();
  await expect(log).toHaveText(all);

  await close.click();
  await page.getByRole("button", { name: "棚に戻る" }).click();
  await page.getByRole("button", { name: /川べりの/ }).click();
  await talkButton(page).click();
  await expect(log).toHaveText(opener);
});

test("返事をもらえなければ、そう伝えて、書いたものを欄に戻す", async ({
  page,
  room,
}) => {
  await enterLibrary(page, room.url);
  await talkButton(page).click();
  const { chat, log, message, send } = chatOn(page);
  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/sendChatMessage", async (route) => {
    await answer.promise;
    await route.abort();
  });
  await message.fill("本が好き");
  await send.click();
  await message.fill("待つ間に書いた続き");
  answer.resolve();

  await expect(chat.getByRole("alert")).toHaveText(
    "返事をもらえませんでした。もう一度送ってください",
  );
  await expect(message).toHaveValue("本が好き\n待つ間に書いた続き");
  await expect(log).toHaveText("みほん: 感想でも質問でも、どうぞ");

  await page.unrouteAll();
  await send.click();
  await expect(log).toContainText("覚えておくね");
  await expect(chat.getByRole("alert")).toBeHidden();
});

test("長い会話は、いちばん新しい発言が見えるように開く。画面が低くなっても、前の発言を見ているときに送っても、新しい発言が見える", async ({
  page,
  room,
}) => {
  await talkBefore(page, room.url, 6);
  await enterLibrary(page, room.url);
  const { log, message, close } = chatOn(page);
  const newest = log.getByText("決まったこと").last();
  await talkButton(page).click();
  await expect(newest).toBeInViewport({ ratio: 1 });
  await expect(log.getByText("1回目")).not.toBeInViewport();

  await close.click();
  await talkButton(page).click();
  await expect(newest).toBeInViewport({ ratio: 1 });
  // キーボードが出ると、画面はその分だけ低くなる
  await page.setViewportSize({ width: 390, height: 420 });
  await expect(newest).toBeInViewport({ ratio: 1 });
  await expect(message).toBeInViewport({ ratio: 1 });

  await log.getByText("1回目").scrollIntoViewIfNeeded();
  await expect(newest).not.toBeInViewport();
  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/sendChatMessage", async (route) => {
    await answer.promise;
    await route.continue();
  });
  await message.fill("7回目");
  await message.press("Enter");
  await expect(log.getByText("考えています")).toBeInViewport({ ratio: 1 });
  answer.resolve();
  await expect(log).toContainText("7回目みほん");
  await expect(newest).toBeInViewport({ ratio: 1 });
});

test("漢字への変換を決めるEnterでは送らず、ShiftとEnterで改行する", async ({
  page,
  room,
}) => {
  await enterLibrary(page, room.url);
  await talkButton(page).click();
  const { log, message } = chatOn(page);
  await message.focus();
  const keyboard = await page.context().newCDPSession(page);
  await keyboard.send("Input.imeSetComposition", {
    text: "ほん",
    selectionStart: 2,
    selectionEnd: 2,
  });
  await keyboard.send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    key: "Enter",
    code: "Enter",
  });
  await keyboard.send("Input.insertText", { text: "本" });
  // Safari の伝え方。変換は終わったことになっていて、番号だけが違う
  await message.dispatchEvent("keydown", { key: "Enter", keyCode: 229 });
  await message.press("Shift+Enter");
  await expect(message).toHaveValue("本\n");
  await expect(log).toHaveText("みほん: 感想でも質問でも、どうぞ");

  await message.press("Enter");
  await expect(log).toContainText("自分: 本みほん");
});

test("前の会話を開けなければ、そう伝えて、後からもう一度開ける。開けるまでは送れない", async ({
  page,
  room,
}) => {
  await talkBefore(page, room.url, 1);
  let answer = Promise.withResolvers<void>();
  await page.route("**/actions/getChat", async (route) => {
    await answer.promise;
    await route.abort();
  });
  await enterLibrary(page, room.url);
  await talkButton(page).click();
  const { chat, log, message, send } = chatOn(page);
  await expect(chat).toContainText("前の会話を開いています");
  await message.fill("聞こえる？");
  await expect(send).toBeDisabled();
  answer.resolve();
  await expect(chat.getByRole("alert")).toHaveText(
    "前の会話を開けませんでした",
  );
  await expect(send).toBeDisabled();

  answer = Promise.withResolvers();
  await page.unrouteAll();
  await chat.getByRole("button", { name: "もう一度" }).click();
  await expect(log).toContainText("1回目");
  await expect(send).toBeEnabled();
});

test("会話を読み直している途中に送っても、後から届いた古い会話に、返事を消されない", async ({
  page,
  room,
}) => {
  await page.clock.install();
  await enterLibrary(page, room.url);
  await talkButton(page).click();
  const { log, message, close } = chatOn(page);
  await expect(log).toContainText("感想でも質問でも");
  await close.click();
  await page.clock.fastForward("01:00");

  const old = Promise.withResolvers<void>();
  await page.route("**/actions/getChat", async (route) => {
    const response = await route.fetch();
    await old.promise;
    await route.fulfill({ response }).catch(() => undefined);
  });
  await talkButton(page).click();
  await message.fill("本が好き");
  await message.press("Enter");
  await expect(log).toContainText("覚えておくね");
  old.resolve();
  await page.unrouteAll({ behavior: "wait" });
  await expect(log).toContainText("覚えておくね");
});

test("話しかけるボタンは、画面を送っている間だけ小さくなる。いちばん下まで送れば、記事のボタンに重ならない", async ({
  page,
  room,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await enterLibrary(page, room.url);
  await openArticle(page);
  const talk = async () =>
    (await talkButton(page).boundingBox()) ?? { y: 0, width: 0 };
  await expect.poll(async () => (await talk()).width).toBe(56);

  await page.getByRole("article").hover();
  await page.mouse.wheel(0, 9999);
  await expect.poll(async () => (await talk()).width).toBeLessThan(50);
  await page.clock.fastForward(700);
  await expect.poll(async () => (await talk()).width).toBe(56);

  const remove = page.getByRole("button", { name: "棚から外す" });
  await expect(remove).toBeInViewport({ ratio: 1 });
  const box = await remove.boundingBox();
  expect(box && box.y + box.height).toBeLessThan((await talk()).y);
});
