import type { Page } from "@playwright/test";
import { expect, test } from "./room";

const lighthouse = /灯台の光は/;

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });

async function openProfile(page: Page) {
  await button(page, "関心プロファイル").click();
  return page.getByRole("region", { name: "反応の集計" });
}

/** 開いている画面から話しかけて、記録してもらう。 */
async function react(page: Page, message: string) {
  await button(page, "みほんに話しかける").click();
  await page
    .getByRole("textbox", { name: "みほんへのメッセージ" })
    .fill(message);
  await button(page, "送る").click();
  await expect(page.getByText("記録しました")).toBeVisible();
  await page.keyboard.press("Escape");
}

test("感想を話すと、棚の記事と、反応の集計に、すぐに出る。その記事を棚から外すと、集計からも消える", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await button(page, "図書館への入口").click();
  const tally = await openProfile(page);
  await expect(tally).toContainText(
    "記録した反応 0件まだ記録はありません。右下のボタンから感想を話すと、ここに残ります",
  );
  await react(page, "本が好き");
  await expect(tally).toContainText("記録した反応 1件");
  const categories = tally.getByRole("list", { name: "分類ごとの数" });
  await expect(categories.getByRole("listitem")).toHaveText(["図書館全体1件"]);

  await button(page, "棚に戻る").click();
  await expect(button(page, lighthouse)).not.toContainText("反応");
  await button(page, lighthouse).click();
  await react(page, "光の話をもっと読みたい");
  await button(page, "棚に戻る").click();
  await expect(button(page, lighthouse)).toContainText("反応 1件");

  await openProfile(page);
  await expect(tally).toContainText("記録した反応 2件");
  await expect(categories.getByRole("listitem")).toHaveText([
    /1件$/,
    "図書館全体1件",
  ]);
  const newest = tally.getByRole("list", { name: "新しい反応" });
  await expect(newest.getByRole("listitem")).toContainText([
    "灯台の光は、なぜ遠くまで届くのか光の話をもっと読みたい",
    "図書館全体への反応本が好き",
  ]);

  await button(page, "棚に戻る").click();
  await button(page, lighthouse).click();
  await button(page, "棚から外す").click();
  await button(page, "外す").click();
  await openProfile(page);
  await expect(tally).toContainText("記録した反応 1件");
  await expect(tally).not.toContainText("灯台");
});

test("反応の集計を開けなければ、そう伝えて、後からもう一度開ける。関心プロファイルは書ける", async ({
  page,
  room,
}) => {
  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/getFeedback", async (route) => {
    await answer.promise;
    await route.abort();
  });
  await page.goto(room.url);
  await button(page, "図書館への入口").click();
  const tally = await openProfile(page);
  await expect(tally).toContainText("数えています");
  answer.resolve();
  await expect(tally.getByRole("alert")).toHaveText(
    "反応の集計を開けませんでした",
  );
  await expect(
    page.getByRole("textbox", { name: "集めるもの" }),
  ).toBeEditable();

  await page.unrouteAll();
  await tally.getByRole("button", { name: "もう一度" }).click();
  await expect(tally).toContainText("記録した反応 0件");
});
