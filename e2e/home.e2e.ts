import { expect, test } from "./room";

test("お部屋を開くと、時計とキャラクターと天気が見える。外のサーバーにはつながない", async ({
  page,
  room,
}) => {
  const requested = new Set<string>();
  page.on("request", (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol !== "data:") requested.add(`${origin}/`);
  });
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");

  await page.goto(room.url);

  await expect(page.getByText("21:05 09")).toBeVisible();
  await expect(page.getByText("12月24日（木）")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "見本町 晴れ 18°C 21° / 12°" }),
  ).toBeVisible();
  const picture = page.getByRole("img", { name: "白くて丸い生きもの" });
  await expect(picture).toBeVisible();
  await expect(picture).not.toHaveJSProperty("naturalWidth", 0);
  await page.clock.setFixedTime("2026-12-24T21:06:10+09:00");
  await expect(page.getByText("21:06 10")).toBeVisible();
  expect([...requested]).toEqual([room.url]);
});

test("動かす場所のページに色や書体が付いていても、お部屋の見た目は変わらない", async ({
  page,
  room,
}) => {
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");
  await page.goto(room.url);
  await page.addStyleTag({
    content: `
      :root { color-scheme: light }
      body { background: white; color: navy; font-family: serif }
    `,
  });

  const day = page.getByText("12月24日（木）");
  await expect(day).toHaveCSS("color", "rgb(245, 242, 236)");
  await expect(day).toHaveCSS("font-family", "system-ui, sans-serif");
  await expect(day).toHaveCSS("color-scheme", "dark");
});

test("動かす場所が上と下に重ねるものの分だけ、お部屋が低くなり、時計は切り欠きを避けて下がる", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  const main = page.getByRole("main");
  const clock = page.getByText(/^\d\d:\d\d \d\d$/);
  const measure = async () => ({
    height: (await main.boundingBox())?.height ?? 0,
    clockTop: (await clock.boundingBox())?.y ?? 0,
  });
  const before = await measure();

  await page.addStyleTag({
    content: `
      :root { --room-inset-top: 50px; --room-inset-bottom: 20px; --room-safe-top: 30px }
    `,
  });

  expect(await measure()).toEqual({
    height: before.height - 70,
    clockTop: before.clockTop + 30,
  });
});

test("キャラクターをつつくたびに、天気と時刻に合わせたセリフが順に出る", async ({
  page,
  room,
}) => {
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");
  await page.goto(room.url);
  const bubble = page.getByRole("status");
  await expect(bubble).toHaveText("いらっしゃい");
  await expect(page.getByRole("button", { name: "見本町 晴れ" })).toBeVisible();

  const character = page.getByRole("button", { name: "みほんをつつく" });
  await character.click();
  await expect(bubble).toHaveText("いい天気だね");
  await character.click();
  await expect(bubble).toHaveText("こんばんは");

  await page.getByRole("button", { name: "見本町 晴れ" }).click();
  await page.getByRole("button", { name: "天気を閉じる" }).click();
  await expect(bubble).toHaveText("いらっしゃい");
});

test("天気を押すと詳しい表示が開き、取り直せる。立ち上げ直しても、その天気が残っている", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "見本町 晴れ" }).click();
  const panel = page.getByRole("dialog", { name: "天気" });
  await expect(panel).toContainText("見本町 晴れ");

  const refresh = panel.getByRole("button", { name: "取り直す" });
  await refresh.click();
  await expect(panel).toContainText("見本町 雨");

  await room.stop();
  await refresh.click();
  await expect(panel.getByRole("alert")).toContainText("取れませんでした");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page.getByRole("button", { name: "見本町 雨" })).toBeVisible();

  await room.start();
  await page.goto(room.url);
  await expect(page.getByRole("button", { name: "見本町 雨" })).toBeVisible();
});

test("取り直せなかったら、前の天気を出したまま、そう伝える", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "見本町 晴れ" }).click();
  await page.route("**/actions/refreshWeather", async (route) => {
    const before = await route.fetch({ url: `${room.url}actions/getWeather` });
    const { weather } = (await before.json()) as { weather: object };
    await route.fulfill({ json: { weather: { ...weather, stale: true } } });
  });

  const panel = page.getByRole("dialog", { name: "天気" });
  await panel.getByRole("button", { name: "取り直す" }).click();
  await expect(panel).toContainText("時点。取り直せなかったので、前の天気です");
  await expect(panel.getByRole("alert")).toHaveText(
    "取れませんでした。少し待ってから、もう一度押してください",
  );
});

test("天気を待つ間も、取れなくても、お部屋は開いていて、後からもう一度見られる", async ({
  page,
  room,
}) => {
  let answer = Promise.withResolvers<void>();
  await page.route("**/actions/*", async (route) => {
    await answer.promise;
    await route.fulfill({ json: { weather: null } });
  });

  await page.goto(room.url);
  await expect(page.getByRole("status")).toHaveText("いらっしゃい");
  await page.getByRole("button", { name: "見本町の天気を見ています" }).click();
  const panel = page.getByRole("dialog", { name: "天気" });
  await expect(panel).toContainText("見本町の天気を見ています");
  answer.resolve();
  await expect(panel).toContainText("天気を取れませんでした");
  // パネルの外の、暗くなっているところを押す
  await page.mouse.click(10, 10);
  await expect(panel).toBeHidden();

  answer = Promise.withResolvers();
  await page.getByRole("button", { name: "天気を取れませんでした" }).click();
  await panel.getByRole("button", { name: "もう一度見る" }).click();
  await expect(
    panel.getByRole("button", { name: "見ています" }),
  ).toBeDisabled();
  answer.resolve();
  await expect(panel.getByRole("alert")).toHaveText(
    "取れませんでした。少し待ってから、もう一度押してください",
  );

  await page.unrouteAll();
  await panel.getByRole("button", { name: "もう一度見る" }).click();
  await expect(panel).toContainText("見本町 晴れ");
  await expect(panel.getByRole("alert")).toBeHidden();
});

test("アクションの口はこの端末にだけ開き、知らない名前と、ほかのサイトから送れる形を断る", async ({
  request,
  room,
}) => {
  const post = async (name: string, type: string, data: string) =>
    (
      await request.post(`${room.url}actions/${name}`, {
        headers: { "content-type": type },
        data,
      })
    ).status();

  expect(new URL(room.url).hostname).toBe("127.0.0.1");
  expect(await post("getWeather", "application/json", "{}")).toBe(200);
  expect(await post("getWeather", "text/plain", "{}")).toBe(415);
  expect(await post("getWeather", "application/json", "{")).toBe(400);
  expect(await post("getWeather", "application/json", "1")).toBe(400);
  expect(await post("toString", "application/json", "{}")).toBe(404);
});
