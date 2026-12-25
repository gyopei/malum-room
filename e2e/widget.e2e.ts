import type { Page } from "@playwright/test";
import { expect, test } from "./room";

async function open(page: Page, url: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");
  await page.goto(`${url}widget`);
}

test("小さく置くと、時刻、天気、キャラクター、通知の数が出る", async ({
  page,
  request,
  room,
}) => {
  await request.post(`${room.url}actions/addNotification`, {
    data: { title: "1件目" },
  });
  await open(page, room.url, 168, 168);

  await expect(page.getByText("21:05")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("晴れ18°C")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("通知 1件")).toBeInViewport({ ratio: 1 });
  await expect(
    page.getByRole("img", { name: "白くて丸い生きもの" }),
  ).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("12月24日（木）")).toBeHidden();
  await expect(page.getByText("1件目")).toBeHidden();
});

test("大きく置くと、日付と吹き出しも出る。吹き出しは挨拶で、通知があれば、いちばん新しいものの題になる", async ({
  page,
  request,
  room,
}) => {
  await open(page, room.url, 360, 360);
  await expect(page.getByText("12月24日（木）")).toBeVisible();
  await expect(page.getByText("いらっしゃい")).toBeVisible();
  await expect(page.getByText(/^通知/)).toBeHidden();

  await request.post(`${room.url}actions/addNotification`, {
    data: { title: "1件目" },
  });
  await page.reload();
  await expect(page.getByText("1件目")).toBeVisible();
  await expect(page.getByText("いらっしゃい")).toBeHidden();
});

test("横に長く置くと、日付までが箱に収まり、吹き出しは出ない", async ({
  page,
  request,
  room,
}) => {
  await request.post(`${room.url}actions/addNotification`, {
    data: { title: "1件目" },
  });
  await open(page, room.url, 360, 168);
  await expect(page.getByText("12月24日（木）")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("通知 1件")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("1件目")).toBeHidden();
});

test("天気が取れなくても、時刻とキャラクターは出る", async ({ page, room }) => {
  await page.route("**/actions/getWeather", (route) => route.abort());
  await open(page, room.url, 168, 168);
  await expect(page.getByText("21:05")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "白くて丸い生きもの" }),
  ).toBeVisible();
  await expect(page.getByText("晴れ")).toBeHidden();
});
