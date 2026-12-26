import type { APIRequestContext, Page } from "@playwright/test";
import type { ActionRequest } from "../contract/actions";
import { expect, test } from "./room";

/** 画面の外から、通知を届ける。 */
async function notify(
  request: APIRequestContext,
  url: string,
  given: ActionRequest<"addNotification">,
) {
  const response = await request.post(`${url}actions/addNotification`, {
    data: given,
  });
  expect(response.ok()).toBe(true);
}

const bubble = (page: Page) => page.getByRole("status");
const panel = (page: Page) => page.getByRole("dialog", { name: "通知" });
const open = (page: Page) => bubble(page).getByRole("button").click();

test("届いた通知が吹き出しに出て、押すと一覧が開く。全部読むと、吹き出しは挨拶に戻る", async ({
  page,
  request,
  room,
}) => {
  await notify(request, room.url, { title: "1件目" });
  await notify(request, room.url, { title: "2件目" });
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");
  await page.goto(room.url);
  await expect(
    page.getByRole("button", { name: "2件目（通知を開く。未読2件）" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "みほんをつつく" }).click();
  await expect(bubble(page)).toHaveText("お知らせが届いてるよ");
  await page.getByRole("button", { name: "見本町 晴れ" }).click();
  await page.getByRole("button", { name: "天気を閉じる" }).click();
  await expect(bubble(page)).toHaveText("2件目");

  await open(page);
  const items = panel(page).getByRole("listitem");
  await expect(items).toContainText([/^2件目.*未読/, /^1件目.*未読/]);
  await items.first().getByRole("button", { name: "2件目" }).first().click();
  await expect(panel(page)).toContainText("未読 1件");
  await expect(items.first()).not.toContainText("未読");
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveText("1件目");

  await open(page);
  await panel(page).getByRole("button", { name: "全部既読にする" }).click();
  await expect(panel(page)).not.toContainText("未読");
  await panel(page).getByRole("button", { name: "「2件目」を消す" }).click();
  await expect(items).toHaveCount(1);
  await panel(page).getByRole("button", { name: "「1件目」を消す" }).click();
  await expect(panel(page)).toContainText(
    "通知はありません新しい記事が並んだことなどが、ここに届きます",
  );
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveText("いらっしゃい");
});

test("リンクのある通知を押すと、リンク先が別の画面で開き、読んだことになる", async ({
  context,
  page,
  request,
  room,
}) => {
  const url = "https://example.com/tour";
  await context.route(url, (route) =>
    route.fulfill({ contentType: "text/plain; charset=utf-8", body: "見学会" }),
  );
  await notify(request, room.url, { title: "灯台の見学会", url });
  await page.goto(room.url);
  await open(page);

  const opened = context.waitForEvent("page");
  await panel(page).getByRole("link", { name: "灯台の見学会" }).click();
  await expect((await opened).getByText("見学会")).toBeVisible();
  await expect(panel(page)).not.toContainText("未読");
});

test("図書館にいる間に届いた通知も、お部屋に戻ると吹き出しに出ている", async ({
  page,
  request,
  room,
}) => {
  await page.goto(room.url);
  await expect(bubble(page)).toHaveText("いらっしゃい");
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await notify(request, room.url, { title: "1件目" });
  await page.getByRole("button", { name: "お部屋に戻る" }).click();
  await expect(bubble(page)).toHaveText("1件目");
});

test("最後の読んでいない記事を読むと、記事が並んだことの通知は、お部屋に戻ったときには消えている", async ({
  page,
  request,
  room,
}) => {
  await notify(request, room.url, {
    title: "図書館に新しい記事が3冊",
    source: "図書館",
  });
  for (const id of [1, 2]) {
    await request.post(`${room.url}actions/markRead`, {
      data: { id, read: true },
    });
  }
  await page.goto(room.url);
  await expect(bubble(page)).toHaveText("図書館に新しい記事が3冊");

  await page.getByRole("button", { name: /^図書館への入口/ }).click();
  const reread = page.waitForResponse("**/actions/getNotifications");
  const shelf = page.getByRole("list", { name: "未読" });
  await shelf.getByRole("button").click();
  await reread;
  await page.getByRole("button", { name: "棚に戻る" }).click();

  // 戻ってからの読み直しが届く前でも、古い通知は出ない
  await page.route("**/actions/getNotifications", () => undefined);
  await page.getByRole("button", { name: "お部屋に戻る" }).click();
  await expect(bubble(page)).toHaveText("いらっしゃい");
});

test("既読にできないときも、消せないときも、そう伝えて、もう一度できる", async ({
  page,
  request,
  room,
}) => {
  await notify(request, room.url, { title: "1件目" });
  await page.goto(room.url);
  await open(page);
  await page.route(/\/actions\/(mark|delete)/, (route) => route.abort());
  const alert = panel(page).getByRole("alert");
  const markAll = panel(page).getByRole("button", { name: "全部既読にする" });
  const item = panel(page).getByRole("button", { name: /^1件目/ });
  const remove = panel(page).getByRole("button", { name: "「1件目」を消す" });

  await item.click();
  await expect(alert).toHaveText(
    "既読にできませんでした。もう一度押してください",
  );
  await page.unrouteAll();
  await item.click();
  await expect(alert).toBeHidden();
  await expect(panel(page)).not.toContainText("未読");

  await notify(request, room.url, { title: "2件目" });
  await page.reload();
  await open(page);
  await page.route(/\/actions\/(mark|delete)/, (route) => route.abort());
  await markAll.click();
  await expect(alert).toHaveText(
    "既読にできませんでした。もう一度押してください",
  );
  await expect(markAll).toBeEnabled();
  await remove.click();
  await expect(alert).toHaveText([
    "既読にできませんでした。もう一度押してください",
    "消せませんでした。もう一度押してください",
  ]);
  await page.unrouteAll();
  await remove.click();
  await expect(remove).toBeHidden();
  await expect(panel(page)).toContainText("2件目");
});
