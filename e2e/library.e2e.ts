import { expect, test } from "./room";

test("看板から図書館に入り、棚の記事を開いて読める。読んだ記事は下へ移り、立ち上げ直しても残っている", async ({
  page,
  room,
}) => {
  await page.clock.setFixedTime("2026-12-24T21:05:09+09:00");
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口（未読3件）" }).click();
  await expect(page.getByText("未読 3冊")).toBeVisible();
  await expect(page.getByText("12月24日（木）")).toBeVisible();
  await expect(page.getByRole("img")).toHaveAccessibleName(
    "開いた本を差し出す、白くて丸い生きもの",
  );
  const unread = page.getByRole("list", { name: "未読" });
  await expect(unread.getByRole("button")).toHaveText([
    /灯台の光/,
    /水車小屋/,
    /雲の名前/,
  ]);

  await unread.getByRole("button", { name: /灯台の光/ }).click();
  const article = page.getByRole("article");
  await expect(article).toContainText(
    "しくみ · Sample Magazine · 2026/12/20詳訳",
  );
  await expect(article.getByRole("heading")).toHaveText([
    "灯台の光は、なぜ遠くまで届くのか",
    "英語記事の詳訳ダイジェスト",
    "明かりを大きくしても、遠くへは届かない",
    "光を1つの向きに束ねる",
    "回る光は、灯台の名札になる",
    "いまも残る工夫",
  ]);
  await expect(
    article.getByRole("link", { name: "出典を読む" }),
  ).toHaveAttribute("href", "https://example.com/why-lighthouses-reach");

  await page.getByRole("button", { name: "棚に戻る" }).click();
  await expect(page.getByText("未読 2冊")).toBeVisible();
  const read = page.getByRole("list", { name: "読んだもの" });
  await expect(read.getByRole("button")).toHaveText([/灯台の光/]);

  await room.stop();
  await room.start();
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口（未読2件）" }).click();
  await read.getByRole("button").click();
  await expect(article).toContainText("光を1つの向きに束ねる");
});

test("全部読むと、そう伝え、看板の数が消える", async ({ page, room }) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  for (const title of [/灯台の光/, /水車小屋/, /雲の名前/]) {
    await page.getByRole("button", { name: title }).click();
    await page.getByRole("button", { name: "棚に戻る" }).click();
  }

  await expect(page.getByText("全部読みました")).toBeVisible();
  await expect(page.getByText("読んだもの 3冊")).toBeVisible();
  await expect(page.getByRole("img")).toHaveAccessibleName(
    "首から札を下げた、白くて丸い生きもの",
  );
  await page.getByRole("button", { name: "お部屋に戻る" }).click();
  await expect(
    page.getByRole("button", { name: "図書館への入口", exact: true }),
  ).toBeVisible();
});

test("読んだ記事を未読に戻すと、棚に戻って、また未読に並ぶ", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  const lighthouse = page.getByRole("button", { name: /灯台の光/ });

  // 棚は読んでいる間に読み直すので、戻ったときには、もう読んだほうへ移っている
  // （はじめに棚を読んだときの返事と取り違えないように、読んだ記事が入った返事を待つ）
  const reread = page.waitForResponse(
    async (response) =>
      response.url().endsWith("/actions/getLibrary") &&
      (await response.text()).includes('"readAt":"'),
  );
  await lighthouse.click();
  await reread;
  await page.route("**/actions/getLibrary", (route) => route.abort());
  await page.getByRole("button", { name: "棚に戻る" }).click();
  await expect(page.getByText("未読 2冊")).toBeVisible();
  await page.unrouteAll();

  await lighthouse.click();
  await page.getByRole("button", { name: "未読に戻す" }).click();
  await expect(page.getByText("未読 3冊")).toBeVisible();
  await expect(page.getByText("読んだもの")).toBeHidden();
  await page.getByRole("button", { name: "お部屋に戻る" }).click();
  await expect(
    page.getByRole("button", { name: "図書館への入口（未読3件）" }),
  ).toBeVisible();
});

test("棚から外す前に、一度聞く。やめれば残り、外せば棚から消える", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  const lighthouse = page.getByRole("button", { name: /灯台の光/ });
  await lighthouse.click();
  const askToRemove = page.getByRole("button", { name: "棚から外す" });
  await askToRemove.click();
  await expect(page.getByText("本当に外しますか？")).toBeVisible();
  const cancel = page.getByRole("button", { name: "やめる" });
  await expect(cancel).toBeFocused();
  await cancel.click();
  await expect(page.getByRole("article")).toBeVisible();

  // 続けて2回押しても、聞くところで止まる
  await askToRemove.dblclick();
  // 棚に戻って読み直せなくても、外した記事は、もう並んでいない
  await page.route("**/actions/getLibrary", (route) => route.abort());
  const reread = page.waitForRequest("**/actions/getLibrary");
  await page.getByRole("button", { name: "外す", exact: true }).click();
  await reread;
  await expect(page.getByText("未読 2冊")).toBeVisible();
  await expect(lighthouse).toBeHidden();

  await page.unrouteAll();
  await room.stop();
  await room.start();
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口（未読2件）" }).click();
  await expect(page.getByText("未読 2冊")).toBeVisible();
  await expect(lighthouse).toBeHidden();
});

test("未読に戻せなくても、棚から外せなくても、そう伝えて記事に残り、もう一度試せる", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await page.getByRole("button", { name: /灯台の光/ }).click();
  const alert = page.getByRole("alert");

  await page.route("**/actions/{markRead,deleteArticle}", (route) =>
    route.abort(),
  );
  await page.getByRole("button", { name: "未読に戻す" }).click();
  await expect(alert).toHaveText("未読に戻せませんでした");
  await page.getByRole("button", { name: "棚から外す" }).click();
  await expect(alert).toBeHidden();
  const remove = page.getByRole("button", { name: "外す", exact: true });
  await remove.click();
  await expect(alert).toHaveText("棚から外せませんでした");

  await page.unrouteAll();
  await remove.click();
  await expect(page.getByText("未読 2冊")).toBeVisible();
});

test("本文の無い記事は、要約と出典だけを出す", async ({ page, room }) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await page.getByRole("button", { name: /雲の名前/ }).click();
  await expect(page.getByRole("article")).toHaveText(
    "暮らし雲の名前を覚えると、散歩が少し長くなる空を見上げるきっかけになる、10種類の雲の見分け方。形と高さの2つだけを見ればよい、という話。出典を読むhttps://example.com/ten-clouds",
  );
});

test("長い記事を下まで読んでも、戻るボタンが切り欠きの下に見えていて、戻った棚は上から始まる", async ({
  page,
  room,
}) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(room.url);
  await page.addStyleTag({ content: ":root { --room-safe-top: 30px }" });
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await page.getByRole("button", { name: /灯台の光/ }).click();
  await expect(page.getByText("英語記事の詳訳ダイジェスト")).toBeVisible();
  await page.getByText("https://example.com/").scrollIntoViewIfNeeded();
  await expect(page.getByRole("heading", { level: 1 })).not.toBeInViewport();

  const back = page.getByRole("button", { name: "棚に戻る" });
  await expect(back).toBeInViewport({ ratio: 1 });
  expect((await back.boundingBox())?.y).toBeGreaterThanOrEqual(30);
  await back.click();
  await expect(page.getByText("未読 2冊")).toBeInViewport({ ratio: 1 });
});

test("棚や本文を待つ間も、開けなくても、そう伝えて、後からもう一度開ける", async ({
  page,
  room,
}) => {
  /** 待たせてから、つながらないことにする。返ってきた関数を呼ぶまで待たせる。 */
  const cut = async (name: string) => {
    const answer = Promise.withResolvers<void>();
    await page.route(`**/actions/${name}`, async (route) => {
      await answer.promise;
      await route.abort();
    });
    return answer.resolve;
  };
  const alert = page.getByRole("alert");
  const retry = page.getByRole("button", { name: "もう一度" });

  const giveUpShelf = await cut("getLibrary");
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await expect(page.getByText("棚を開いています")).toBeVisible();
  giveUpShelf();
  await expect(alert).toHaveText("棚を開けませんでした");
  await page.unrouteAll();
  await retry.click();
  await expect(page.getByText("未読 3冊")).toBeVisible();

  const giveUpBody = await cut("getArticle");
  await page.getByRole("button", { name: /灯台の光/ }).click();
  await expect(page.getByText("本文を開いています")).toBeVisible();
  giveUpBody();
  await expect(alert).toHaveText("本文を開けませんでした");
  await expect(page.getByRole("heading")).toHaveText(
    "灯台の光は、なぜ遠くまで届くのか",
  );
  await page.unrouteAll();
  await retry.click();
  await expect(page.getByText("英語記事の詳訳ダイジェスト")).toBeVisible();
  await expect(alert).toBeHidden();
});

test("棚が空なら、そう伝えて、集め方を教える", async ({ page, room }) => {
  await page.route("**/actions/getLibrary", (route) =>
    route.fulfill({
      json: {
        articles: [],
        profile: null,
        status: { running: false, error: null, asOf: null },
      },
    }),
  );
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await expect(page.getByText("棚はまだ空です")).toBeVisible();
  await expect(
    page.getByText(
      "「集めてくる」を押すと、関心に合いそうな記事を探してきます。感想を話すほど、選び方が好みに近づきます",
    ),
  ).toBeVisible();
});

test("関心プロファイルを書いて保存すると、立ち上げ直しても残っている", async ({
  page,
  room,
}) => {
  const interests = page.getByRole("textbox", { name: "集めるもの" });
  const avoid = page.getByRole("textbox", { name: "避けるもの" });
  const open = async () => {
    await page.goto(room.url);
    await page.getByRole("button", { name: "図書館への入口" }).click();
    await page.getByRole("button", { name: "関心プロファイル" }).click();
  };
  await open();
  await expect(interests).toHaveValue("");
  await interests.fill("空と海の話");
  await avoid.fill("怖い話");
  // 棚を読み直せなくても、保存したものは手元に残る
  await page.route("**/actions/getLibrary", (route) => route.abort());
  await page.getByRole("button", { name: "保存する" }).click();
  const saved = page.getByText("保存しました。次に集めるときから使います");
  await expect(saved).toBeVisible();

  // 続きを書くと、保存した知らせは消える。保存しなければ残らない
  await avoid.pressSequentially("と痛い話");
  await expect(saved).toBeHidden();
  await page.getByRole("button", { name: "棚に戻る" }).click();
  await page.getByRole("button", { name: "関心プロファイル" }).click();
  await expect(interests).toHaveValue("空と海の話");
  await expect(avoid).toHaveValue("怖い話");
  await page.unrouteAll();

  await room.stop();
  await room.start();
  await open();
  await expect(interests).toHaveValue("空と海の話");
  await expect(avoid).toHaveValue("怖い話");
});

test("関心プロファイルを保存できなければ、そう伝えて、書いたものを残す", async ({
  page,
  room,
}) => {
  await page.goto(room.url);
  await page.getByRole("button", { name: "図書館への入口" }).click();
  await page.getByRole("button", { name: "関心プロファイル" }).click();
  const interests = page.getByRole("textbox", { name: "集めるもの" });
  const save = page.getByRole("button", { name: "保存する" });
  const alert = page.getByRole("alert");

  await interests.fill(" ");
  await save.click();
  await expect(alert).toHaveText("集めるものを書いてください");
  await interests.fill("空と海の話");
  await expect(alert).toBeHidden();

  const answer = Promise.withResolvers<void>();
  await page.route("**/actions/saveProfile", async (route) => {
    await answer.promise;
    await route.abort();
  });
  await save.click();
  await expect(
    page.getByRole("button", { name: "保存しています" }),
  ).toBeDisabled();
  answer.resolve();
  await expect(alert).toHaveText("保存できませんでした");
  await expect(interests).toHaveValue("空と海の話");

  await page.unrouteAll();
  await save.click();
  await expect(page.getByText("保存しました")).toBeVisible();
  await expect(alert).toBeHidden();
});
