import type { Page } from "@playwright/test";
import { expect, test } from "./room";

/** 集めている間、棚を読み直す間隔。 */
const INTERVAL = 15_000;

async function openShelf(page: Page, url: string) {
  await page.clock.install({ time: "2026-12-24T21:05:00+09:00" });
  await page.goto(url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
}

const collectButton = (page: Page) =>
  page.getByRole("button", { name: "集めてくる" });

/** 見本の記事が並ぶまで、時計を進める。読み直しが先に着くと、並ぶのは次の読み直しになる。 */
async function passUntilCollected(page: Page) {
  await expect(async () => {
    await page.clock.fastForward(INTERVAL);
    await expect(page.getByText("未読 6冊")).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("「集めてくる」を押すと、集まった記事が、開いたままの棚に並ぶ。今日の分が並んだら、続きは明日になる", async ({
  page,
  room,
}) => {
  await openShelf(page, room.url);
  await collectButton(page).click();
  await expect(
    page.getByRole("button", { name: "集めています" }),
  ).toBeDisabled();
  await expect(page.getByRole("status")).toHaveText(
    "本文まで読んで選ぶので、少し時間がかかります",
  );
  await expect(page.getByText("未読 3冊")).toBeVisible();

  await passUntilCollected(page);
  await expect(
    page.getByRole("button", { name: /駅の古い時計/ }),
  ).toBeVisible();
  await expect(page.getByText(/^\d+\/\d+ \d\d:\d\d に収集$/)).toBeVisible();

  // 集め終えたら、もう読み直しにいかない
  let reads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/getLibrary")) reads += 1;
  });
  await page.clock.fastForward(INTERVAL * 4);
  expect(reads).toBe(0);

  await collectButton(page).click();
  await expect(page.getByRole("status")).toHaveText(
    "今日の分は、もう並んでいます。続きは明日にします",
  );
  await expect(page.getByRole("alert")).toBeHidden();
  await expect(collectButton(page)).toBeEnabled();
});

test("棚を読み直している途中に押しても、後から届いた古い棚に、集めている様子を消されない", async ({
  page,
  room,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.clock.install();
  await page.goto(room.url);
  await expect(page.getByRole("button", { name: /未読3件/ })).toBeVisible();
  // しばらく経ってから入ると、手元の棚を出したまま読み直す
  await page.clock.fastForward("10:00");
  const rereading = page.waitForRequest("**/actions/getLibrary");
  await page.route("**/actions/getLibrary", async (route) => {
    const response = await route.fetch();
    await held;
    await route.fulfill({ response });
  });
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await rereading;

  const started = page.waitForResponse("**/actions/collectNews");
  await collectButton(page).click();
  await (await started).finished();
  const old = page.waitForResponse("**/actions/getLibrary");
  release();
  await (await old).finished();

  await passUntilCollected(page);
});

const notStarted =
  "集め始められませんでした。少し待ってから、もう一度押してください";

test("つながらなくて集め始められなければ、そう伝えて、もう一度押せるようにする", async ({
  page,
  room,
}) => {
  await openShelf(page, room.url);
  await page.route("**/actions/collectNews", (route) => route.abort());
  await collectButton(page).click();
  await expect(page.getByRole("alert")).toHaveText(notStarted);
  await expect(collectButton(page)).toBeEnabled();
  await expect(page.getByText("未読 3冊")).toBeVisible();
});

test("前に集めたときの失敗を伝え、今度も頼めなければ、そう伝える", async ({
  page,
  room,
}) => {
  const failed = {
    running: false,
    error: "届かなかった",
    asOf: "2026-12-23T12:00:00.000Z",
  };
  await page.route("**/actions/getLibrary", async (route) => {
    const response = await route.fetch();
    const shelf = (await response.json()) as object;
    await route.fulfill({ response, json: { ...shelf, status: failed } });
  });
  await page.route("**/actions/collectNews", (route) =>
    route.fulfill({ json: { started: false, capped: false, status: failed } }),
  );
  await openShelf(page, room.url);
  await expect(page.getByRole("alert")).toHaveText(
    "前に集めたときは、うまくいきませんでした。棚の記事はそのままです",
  );
  await expect(page.getByText("に収集")).toBeHidden();

  await collectButton(page).click();
  await expect(page.getByRole("alert")).toHaveText(notStarted);
});
