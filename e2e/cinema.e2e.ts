import type { APIRequestContext, Page } from "@playwright/test";
import type { ActionRequest, ActionResponse } from "../contract/actions";
import { expect, test } from "./room";

/** 集めている間、上映を読み直す間隔。 */
const INTERVAL = 15_000;

const FRIDAY = "2027-01-08T16:00:00+09:00";
test.use({ now: FRIDAY });

test.describe("日曜に開くと", () => {
  test.use({ now: "2027-01-10T09:00:00+09:00" });

  test("はじめから、その日の上映が出ている", async ({ page, room }) => {
    await openCinema(page, room.url);
    await expect(dayButton(page, "日")).toHaveAttribute("aria-pressed", "true");
    await expect(showings(page)).toHaveCount(5);
  });
});

async function openCinema(page: Page, url: string) {
  await page.clock.install({ time: FRIDAY });
  await page.goto(url);
  await page.getByRole("button", { name: "映画館への入口" }).click();
}

const showings = (page: Page) =>
  page.getByRole("list", { name: "上映", exact: true }).getByRole("listitem");
const dayButton = (page: Page, name: string) =>
  page.getByRole("group", { name: "見る日" }).getByRole("button", { name });
const notes = (page: Page) => page.getByRole("list", { name: "館ごとの様子" });

/** 画面の外からアクションを呼ぶ。 */
async function call(
  request: APIRequestContext,
  url: string,
  name: "saveTheatres" | "saveShowings",
  data: ActionRequest<"saveTheatres"> | ActionRequest<"saveShowings">,
): Promise<unknown> {
  const response = await request.post(`${url}actions/${name}`, { data });
  expect(response.ok()).toBe(true);
  return response.json();
}

test("看板から映画館に入ると、金曜の夜の上映が時間順に並ぶ。日を選べて、部屋に戻れる", async ({
  page,
  room,
}) => {
  await openCinema(page, room.url);

  await expect(dayButton(page, "金夜")).toHaveAttribute("aria-pressed", "true");
  await expect(showings(page)).toHaveText([
    /^18:10〜20:05灯台守の休日見本座Filmarks$/,
    /^18:30〜20:45夜行バスは海をこえる見本座 · 字幕 · IMAXFilmarks$/,
    /^19:00ちいさな時計屋と.*見本座 · 吹替Filmarks$/,
    /^22:40〜24:55夜行バスは海をこえる見本座 · 吹替Filmarks$/,
  ]);
  await expect(page.getByText("除いた回 1件")).toBeVisible();
  await expect(notes(page)).toHaveText("見本座 · 1/8 16:00 に収集");
  await expect(
    page.getByRole("img", { name: "白くて丸い生きもの" }),
  ).toBeVisible();

  await dayButton(page, "土").click();
  await expect(dayButton(page, "土")).toHaveAttribute("aria-pressed", "true");
  await expect(showings(page).first()).toContainText("10:20〜12:15");

  await dayButton(page, "月").click();
  await expect(notes(page)).toHaveText(
    "見本座の予定は、まだ発表されていません1/8 16:00 に収集",
  );
  await expect(showings(page)).toHaveCount(0);

  await page.getByRole("button", { name: "部屋に戻る" }).click();
  await expect(
    page.getByRole("button", { name: "みほんをつつく" }),
  ).toBeVisible();
});

test("行を押すと公式のページが、Filmarks を押すとその作品の検索が、別の画面で開く", async ({
  page,
  room,
}) => {
  await page
    .context()
    .route(/example\.com|filmarks\.com/, (route) =>
      route.fulfill({ body: "外のページ" }),
    );
  await openCinema(page, room.url);
  const open = async (name: string | RegExp) => {
    const popup = page.waitForEvent("popup");
    await page.getByRole("link", { name }).click();
    return decodeURIComponent((await popup).url());
  };

  expect(await open(/^18:30/)).toBe("https://example.com/cinema/night-bus");
  expect(await open("灯台守の休日をFilmarksで見る")).toBe(
    "https://filmarks.com/search/movies?q=灯台守の休日",
  );
  await expect(showings(page)).toHaveCount(4);
});

test("上映が無い日、まだ集めていない館、読み取れなかった日を、別の文で伝える", async ({
  page,
  request,
  room,
}) => {
  const { theatres } = (await call(request, room.url, "saveTheatres", {
    theatres: [
      { name: "見本座", url: "https://example.com/cinema" },
      { name: "となり座", url: "https://example.com/next-door" },
    ],
  })) as ActionResponse<"saveTheatres">;
  // 金曜だけが読み取れて、上映は無かった
  await call(request, room.url, "saveShowings", {
    theatreId: theatres[0]?.id ?? 0,
    days: [{ date: "2027-01-08", isAnnounced: true, showings: [] }],
  });
  await openCinema(page, room.url);

  await expect(notes(page).getByRole("listitem")).toHaveText([
    /^見本座の上映はありません1\/8 16:00 に収集$/,
    "となり座の予定は、集めていません",
  ]);

  // 前に集めた分があれば、古いと伝えて、並べたままにする
  await dayButton(page, "土").click();
  await expect(notes(page)).toContainText(
    "見本座の新しい予定を読み取れなかったので、前に集めた分です。1/8 16:00 に収集",
  );
  await expect(showings(page)).toHaveCount(5);
  await dayButton(page, "月").click();
  await expect(notes(page)).toContainText(
    "前に集めた分です。見本座の予定は、まだ発表されていません1/8 16:00 に収集",
  );

  await call(request, room.url, "saveShowings", {
    theatreId: theatres[1]?.id ?? 0,
    days: [],
  });
  await page.reload();
  await page.getByRole("button", { name: "映画館への入口" }).click();
  await expect(notes(page)).toContainText(
    "となり座の予定を読み取れませんでした。公式のページを見てください",
  );
});

test("「集めてくる」を押すと、集まった上映が、開いたままの画面に並ぶ", async ({
  page,
  request,
  room,
}) => {
  await call(request, room.url, "saveTheatres", { theatres: [] });
  await openCinema(page, room.url);
  await expect(
    page.getByText("お気に入りの映画館が、まだありません"),
  ).toBeVisible();

  await call(request, room.url, "saveTheatres", {
    theatres: [{ name: "となり座", url: "https://example.com/next-door" }],
  });
  await page.reload();
  await page.getByRole("button", { name: "映画館への入口" }).click();
  await expect(notes(page)).toHaveText("となり座の予定は、集めていません");
  await page.getByRole("button", { name: "集めてくる" }).click();
  await expect(async () => {
    await page.clock.fastForward(INTERVAL);
    await expect(showings(page)).toHaveCount(4, { timeout: 1000 });
  }).toPass();
});

test("集め始められなければ、そう伝えて、もう一度押せるようにする。上映を開けないときも、もう一度試せる", async ({
  page,
  room,
}) => {
  await page.route("**/actions/getShowings", (route) => route.abort());
  await openCinema(page, room.url);
  await expect(page.getByRole("alert")).toHaveText(
    "上映の予定を開けませんでした",
  );
  await page.unrouteAll();
  await page.getByRole("button", { name: "もう一度" }).click();
  await expect(showings(page)).toHaveCount(4);

  await page.route("**/actions/collectShowings", (route) =>
    route.fulfill({ json: { started: false } }),
  );
  await page.getByRole("button", { name: "集めてくる" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "集め始められない映画館がありました。少し待ってから、もう一度押してください",
  );
  await expect(page.getByRole("button", { name: "集めてくる" })).toBeEnabled();
});
