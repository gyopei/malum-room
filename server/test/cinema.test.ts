import { beforeEach, describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { InvalidRequest, type ActionRequest } from "../../contract/actions";
import type { CollectStatus } from "../../contract/library";
import {
  createRoomActions,
  type ShowingsCollector,
  type ShowingsRequest,
} from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

/** 頼まれたことを書き留めるだけの集め役。上映は、テストが届ける。 */
class TestCollector implements ShowingsCollector {
  asked: ShowingsRequest[] = [];
  /** 頼めない館の名前 */
  away: string | null = null;
  private readonly statuses = new Map<number, CollectStatus>();

  status = (theatreId: number) =>
    Promise.resolve(
      this.statuses.get(theatreId) ?? {
        running: false,
        error: null,
        asOf: null,
      },
    );

  start = async (request: ShowingsRequest) => {
    const { id, name } = request.theatre;
    const before = await this.status(id);
    if (name === this.away) {
      this.statuses.set(id, { ...before, error: "頼めなかった" });
      throw new Error("留守");
    }
    this.asked.push(request);
    this.statuses.set(id, { ...before, running: true, error: null });
  };

  finish = async (theatreId: number, save: () => Promise<void>) => {
    const { asOf } = await this.status(theatreId);
    const status = await save().then(
      () => ({ running: false, error: null, asOf: now.toISOString() }),
      () => ({ running: false, error: "並べられなかった", asOf }),
    );
    this.statuses.set(theatreId, status);
    return status;
  };
}

const [FRI, SAT, SUN, MON] = [
  "2027-01-08",
  "2027-01-09",
  "2027-01-10",
  "2027-01-11",
] as const;
const at = (date: string, time: string) => new Date(`${date}T${time}:00+09:00`);
const alpha = { name: "A館", url: "https://example.com/alpha" };
const beta = { name: "B館", url: "https://example.com/beta" };

let now: Date;
let db: LibSQLDatabase;
let collector: TestCollector;
let actions: ReturnType<typeof createRoomActions>;

beforeEach(async () => {
  now = at(FRI, "16:00");
  db = await openDatabase();
  collector = new TestCollector();
  actions = createRoomActions(
    hostWith({ db, showingsCollector: collector, now: () => now }),
  );
});

type Day = ActionRequest<"saveShowings">["days"][number];

/** 上映1回。言わなければ、作品名は時刻から付ける。 */
const show = (
  startsAt: string,
  more: Partial<Day["showings"][number]> = {},
) => ({
  title: `${startsAt}の映画`,
  listedTitle: `${startsAt}の映画`,
  startsAt,
  ...more,
});
const day = (date: string, ...showings: Day["showings"]): Day => ({
  date,
  isAnnounced: true,
  showings,
});

async function saveTheatres(...given: (typeof alpha)[]) {
  const { theatres } = await actions.saveTheatres({ theatres: given });
  return theatres.map(({ id }) => id);
}

async function openAlpha() {
  const [id = 0] = await saveTheatres(alpha);
  return id;
}

async function dayOf(date: string) {
  const { days } = await actions.getShowings({});
  const found = days.find((day) => day.date === date);
  if (!found) throw new Error(`${date} が無い`);
  return found;
}

const times = async (date: string) =>
  (await dayOf(date)).showings.map(({ startsAt }) => startsAt);

describe("どの日を見せるか", () => {
  test.each([
    ["火曜から", at("2027-01-05", "00:00")],
    ["木曜も", at("2027-01-07", "23:59")],
    ["金曜も", at(FRI, "00:00")],
    ["月曜の終わりまで", at(MON, "23:59")],
  ])("%s、同じ週末の金土日月になる", async (_, time) => {
    now = time;
    const { days } = await actions.getShowings({});
    expect(days.map(({ date }) => date)).toEqual([FRI, SAT, SUN, MON]);
  });

  test("火曜になると、次の週末に移る。今日の日付は、日本時間で数える", async () => {
    now = at("2027-01-12", "00:00");
    const { days, today } = await actions.getShowings({});
    expect(days[0]?.date).toBe("2027-01-15");
    expect(today).toBe("2027-01-12");
  });
});

describe("上映の並べ方", () => {
  test("始まる時刻の順に、館を混ぜて並べる。夜中の回は、その日の最後になる", async () => {
    const [a = 0, b = 0] = await saveTheatres(alpha, beta);
    await actions.saveShowings({
      theatreId: a,
      days: [day(SAT, show("24:30"), show("20:10"), show("09:00"))],
    });
    await actions.saveShowings({
      theatreId: b,
      days: [day(SAT, show("00:10"), show("12:00"))],
    });
    const { showings } = await dayOf(SAT);
    expect(
      showings.map(({ theatreId, startsAt }) => [theatreId, startsAt]),
    ).toEqual([
      [a, "09:00"],
      [b, "12:00"],
      [a, "20:10"],
      [b, "24:10"],
      [a, "24:30"],
    ]);
  });

  test("時刻、作品名、上映形態、公式のページを返す。書いてないことは null か空になる", async () => {
    const theatreId = await openAlpha();
    const url = "https://example.com/films/1";
    await actions.saveShowings({
      theatreId,
      days: [
        day(
          SAT,
          show("22:30", {
            title: "見本の映画",
            listedTitle: "（字幕）見本の映画【IMAX】",
            endsAt: "00:35",
            formats: ["字幕", "IMAX"],
            url,
          }),
          show("23:00"),
          show("23:10", { url: "javascript:alert(1)" }),
        ),
      ],
    });
    const { showings } = await dayOf(SAT);
    expect(showings.slice(0, 2)).toEqual([
      {
        theatreId,
        title: "見本の映画",
        startsAt: "22:30",
        endsAt: "24:35",
        formats: ["字幕", "IMAX"],
        url,
      },
      {
        theatreId,
        title: "23:00の映画",
        startsAt: "23:00",
        endsAt: null,
        formats: [],
        url: alpha.url,
      },
    ]);
    expect(showings[2]).toMatchObject({ startsAt: "23:10", url: alpha.url });
  });

  test("朝まで続く回の終わりも、始まった日の続きとして数える", async () => {
    const theatreId = await openAlpha();
    const allNight = show("23:00", { endsAt: "06:10" });
    await actions.saveShowings({ theatreId, days: [day(SAT, allNight)] });
    expect((await dayOf(SAT)).showings).toMatchObject([{ endsAt: "30:10" }]);
  });

  test("1桁で書かれた時刻も、2桁にそろえて並べる", async () => {
    const theatreId = await openAlpha();
    const early = show("9:05", { endsAt: "9:50" });
    await actions.saveShowings({
      theatreId,
      days: [day(SAT, show("10:00"), early)],
    });
    expect((await dayOf(SAT)).showings).toMatchObject([
      { startsAt: "09:05", endsAt: "09:50" },
      { startsAt: "10:00" },
    ]);
  });

  test("金曜は、17時からの回だけを並べる", async () => {
    const theatreId = await openAlpha();
    const showings = [show("16:59"), show("17:00"), show("24:05")];
    await actions.saveShowings({
      theatreId,
      days: [day(FRI, ...showings), day(MON, ...showings)],
    });
    expect(await times(FRI)).toEqual(["17:00", "24:05"]);
    expect(await times(MON)).toEqual(["16:59", "17:00", "24:05"]);
  });

  test("舞台挨拶の回は並べず、数だけを返す。印が無くても、公式の作品名に書いてあれば見分ける", async () => {
    const theatreId = await openAlpha();
    await actions.saveShowings({
      theatreId,
      days: [
        day(
          FRI,
          show("10:00", { isStageGreeting: true }),
          show("18:00", { isStageGreeting: true }),
          show("19:00", { listedTitle: "見本の映画 初日舞台挨拶 全国生中継" }),
          show("19:10", { listedTitle: "見本の映画 舞台あいさつ付き上映" }),
          show("20:00"),
        ),
      ],
    });
    expect(await dayOf(FRI)).toMatchObject({
      showings: [{ startsAt: "20:00" }],
      stageGreetings: 3,
    });
  });
});

describe("上映が並ばない理由", () => {
  const stateOf = async (date: string) => {
    const { theatres, showings } = await dayOf(date);
    return { ...theatres[0], times: showings.map(({ startsAt }) => startsAt) };
  };

  test("上映が無い、まだ発表が無い、読み取れなかった、まだ集めていない、を分けて返す", async () => {
    const theatreId = await openAlpha();
    expect(await stateOf(FRI)).toMatchObject({
      state: "uncollected",
      collectedAt: null,
    });

    await actions.saveShowings({
      theatreId,
      days: [
        day(FRI, show("18:00")),
        day(SAT),
        { date: SUN, isAnnounced: false, showings: [] },
      ],
    });
    const collectedAt = now.toISOString();
    const read = { collectedAt, isUnreadable: false };
    expect(await stateOf(FRI)).toMatchObject({ state: "showing", ...read });
    expect(await stateOf(SAT)).toMatchObject({ state: "none", ...read });
    expect(await stateOf(SUN)).toMatchObject({ state: "unannounced", ...read });
    expect(await stateOf(MON)).toMatchObject({
      state: "uncollected",
      collectedAt: null,
      isUnreadable: true,
    });

    // 次に読み取れなくても、前に何と分かっていたかは残る
    await actions.saveShowings({ theatreId, days: [] });
    const outdated = { collectedAt, isUnreadable: true };
    expect(await stateOf(SAT)).toMatchObject({ state: "none", ...outdated });
    expect(await stateOf(SUN)).toMatchObject({
      state: "unannounced",
      ...outdated,
    });
  });

  test("上映が入っていれば、発表が無いと言われても、上映があるものとする", async () => {
    const theatreId = await openAlpha();
    const contradictory = { ...day(SAT, show("10:00")), isAnnounced: false };
    await actions.saveShowings({ theatreId, days: [contradictory] });
    expect(await stateOf(SAT)).toMatchObject({ state: "showing" });
  });

  test("集め直すと、その日の分がまるごと入れ替わる。読み取れなかった日は、前の分と、集めた時刻を残す", async () => {
    const theatreId = await openAlpha();
    const first = now.toISOString();
    await actions.saveShowings({
      theatreId,
      days: [day(SAT, show("10:00"), show("12:00")), day(SUN, show("14:00"))],
    });

    now = at(FRI, "20:00");
    await actions.saveShowings({ theatreId, days: [day(SAT, show("11:00"))] });
    expect(await stateOf(SAT)).toMatchObject({
      state: "showing",
      collectedAt: now.toISOString(),
      times: ["11:00"],
    });
    expect(await stateOf(SUN)).toMatchObject({
      state: "showing",
      isUnreadable: true,
      collectedAt: first,
      times: ["14:00"],
    });

    await actions.saveShowings({ theatreId, days: [day(SUN, show("15:00"))] });
    expect(await stateOf(SUN)).toMatchObject({
      state: "showing",
      isUnreadable: false,
      times: ["15:00"],
    });
  });

  test("集め役が失敗したときも、前の分を残して、読み取れなかったと返す", async () => {
    const theatreId = await openAlpha();
    await actions.saveShowings({ theatreId, days: [day(SAT, show("10:00"))] });
    collector.away = alpha.name;
    await actions.collectShowings({});
    expect(await stateOf(SAT)).toMatchObject({
      state: "showing",
      isUnreadable: true,
      times: ["10:00"],
    });
    expect(await stateOf(SUN)).toMatchObject({
      state: "uncollected",
      isUnreadable: true,
    });

    // 次の週末の分は、まだ頼んでいない
    now = at("2027-01-12", "09:00");
    expect(await stateOf("2027-01-15")).toMatchObject({
      state: "uncollected",
      isUnreadable: false,
    });
  });

  test("過ぎた日の分は、集め直しに入っていなくても、そのまま残る", async () => {
    const theatreId = await openAlpha();
    await actions.saveShowings({ theatreId, days: [day(FRI, show("18:00"))] });
    now = at(SAT, "09:00");
    await actions.saveShowings({ theatreId, days: [day(SAT, show("10:00"))] });
    const kept = { isUnreadable: false, times: ["18:00"] };
    expect(await stateOf(FRI)).toMatchObject(kept);

    collector.away = alpha.name;
    await actions.collectShowings({});
    expect(await stateOf(FRI)).toMatchObject(kept);
    expect(await stateOf(SAT)).toMatchObject({ isUnreadable: true });
  });

  test("次の週末の分が届くと、前の週末の分は消える", async () => {
    const theatreId = await openAlpha();
    await actions.saveShowings({ theatreId, days: [day(MON, show("10:00"))] });
    now = at("2027-01-12", "09:00");
    await actions.saveShowings({
      theatreId,
      days: [day("2027-01-15", show("18:00"))],
    });
    now = at(MON, "09:00");
    expect(await stateOf(MON)).toMatchObject({ state: "uncollected" });
  });

  test("並べられなければ、集め役に失敗を伝える", async () => {
    const theatreId = await openAlpha();
    await db.run(sql`DROP TABLE cinema_days`);
    expect(
      await actions.saveShowings({ theatreId, days: [day(SAT)] }),
    ).toMatchObject({ status: { error: "並べられなかった" } });
  });
});

describe("上映を集めてもらう", () => {
  test("館ごとに、今日からの日付を渡して頼む。終わるのは待たない", async () => {
    await saveTheatres(alpha, beta);
    now = at(SUN, "10:00");
    expect(await actions.collectShowings({})).toEqual({ started: true });
    expect(collector.asked).toMatchObject([
      { theatre: alpha, dates: [SUN, MON] },
      { theatre: beta, dates: [SUN, MON] },
    ]);
    const { theatres } = await actions.getShowings({});
    expect(theatres.map(({ status }) => status.running)).toEqual([true, true]);
  });

  test("頼めない館があっても、ほかの館は集め始める", async () => {
    await saveTheatres(alpha, beta);
    collector.away = alpha.name;
    expect(await actions.collectShowings({})).toEqual({ started: false });
    expect(collector.asked).toMatchObject([{ theatre: beta }]);
  });

  test("もう集めている館には、重ねて頼まない", async () => {
    await saveTheatres(alpha);
    await actions.collectShowings({});
    expect(await actions.collectShowings({})).toEqual({ started: true });
    expect(collector.asked).toHaveLength(1);
  });
});

describe("お気に入りの映画館", () => {
  test("渡した順に並ぶ。同じ名前の館は上映を残し、渡さなかった館は上映と一緒に消える", async () => {
    const [a = 0, b = 0] = await saveTheatres(alpha, beta);
    for (const theatreId of [a, b]) {
      await actions.saveShowings({
        theatreId,
        days: [day(SAT, show("10:00"))],
      });
    }

    const moved = { ...beta, url: "https://example.com/new-beta" };
    await saveTheatres({ name: "C館", url: "https://example.com/c" }, moved);
    const { theatres } = await actions.getShowings({});
    expect(theatres).toMatchObject([{ name: "C館" }, { id: b, ...moved }]);
    expect((await dayOf(SAT)).showings).toMatchObject([{ theatreId: b }]);

    // 同じ名前で戻しても、前の上映は戻らない
    await saveTheatres(alpha);
    expect(await times(SAT)).toEqual([]);
  });

  test("同じ名前の館、同じ日付を2つ渡すのと、無い館の上映は断る", async () => {
    const refused = (asked: Promise<unknown>) =>
      asked.then(
        () => "断らなかった",
        (error: unknown) => error,
      );
    expect(await refused(saveTheatres(alpha, alpha))).toBeInstanceOf(
      InvalidRequest,
    );
    const theatreId = await openAlpha();
    expect(
      await refused(
        actions.saveShowings({ theatreId, days: [day(SAT), day(SAT)] }),
      ),
    ).toBeInstanceOf(InvalidRequest);
    expect(
      await refused(actions.saveShowings({ theatreId: 99, days: [day(SAT)] })),
    ).toBeInstanceOf(InvalidRequest);
  });
});
