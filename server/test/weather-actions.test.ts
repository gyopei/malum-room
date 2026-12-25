import {
  afterEach,
  beforeEach,
  describe,
  expect,
  type Mock,
  spyOn,
  test,
} from "bun:test";
import { sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { InvalidRequest } from "../../contract/actions";
import type { WeatherReport } from "../../contract/weather";
import {
  createRoomActions,
  type WeatherSource,
} from "../src/actions/room-actions";
import type { Database } from "../src/db/database";
import { hostWith, openDatabase, report } from "./room";

const MINUTE = 60 * 1000;
const start = new Date("2026-12-24T21:00:00+09:00");

/** 時刻と、外から取れる天気を、テストから動かせる部屋。 */
class TestRoom {
  now = start;
  source: WeatherSource = () => Promise.resolve(report);
  fetched = 0;
  actions;

  constructor(db: Database) {
    this.actions = createRoomActions(
      hostWith({
        db,
        now: () => this.now,
        fetchWeather: () => {
          this.fetched += 1;
          return this.source();
        },
      }),
    );
  }

  wait(minutes: number) {
    this.now = new Date(this.now.getTime() + minutes * MINUTE);
  }

  becomes(change: Partial<WeatherReport>) {
    this.source = () => Promise.resolve({ ...report, ...change });
  }

  goesDown() {
    this.source = () => Promise.reject(new Error("つながらない"));
  }

  async weather() {
    return (await this.actions.getWeather({})).weather;
  }

  async refreshed() {
    return (await this.actions.refreshWeather({})).weather;
  }
}

let db: LibSQLDatabase;
let room: TestRoom;
let log: Mock<typeof console.error>;

beforeEach(async () => {
  log = spyOn(console, "error").mockImplementation(() => undefined);
  db = await openDatabase();
  room = new TestRoom(db);
});

afterEach(() => {
  log.mockRestore();
});

describe("天気を見る", () => {
  test("取ってきた天気を、取った時刻と一緒に返す", async () => {
    expect(await room.weather()).toEqual({
      ...report,
      fetchedAt: "2026-12-24T12:00:00.000Z",
      stale: false,
    });
  });

  test("1時間のあいだは残した天気を返し、過ぎたら取り直す", async () => {
    await room.weather();
    room.becomes({ temperature: 5 });

    room.wait(59);
    expect(await room.weather()).toMatchObject({ temperature: 8.4 });
    expect(room.fetched).toBe(1);

    room.wait(1);
    expect(await room.weather()).toMatchObject({
      temperature: 5,
      fetchedAt: "2026-12-24T13:00:00.000Z",
    });
    expect(room.fetched).toBe(2);
  });

  test("立ち上げ直しても、取った天気が残っている", async () => {
    const folder = mkdtempSync(path.join(tmpdir(), "room-"));
    const file = `file:${path.join(folder, "room.db")}`;
    try {
      const before = await new TestRoom(await openDatabase(file)).weather();
      const again = new TestRoom(await openDatabase(file));
      again.goesDown();
      expect(await again.weather()).toEqual(before);
      expect(again.fetched).toBe(0);
    } finally {
      rmSync(folder, { recursive: true });
    }
  });

  test("残したものが読めない形なら、取り直す", async () => {
    await room.weather();
    await db.run(sql`update weather_cache set payload = '{"label":"晴れ"}'`);
    expect(await room.weather()).toMatchObject({ temperature: 8.4 });
    expect(room.fetched).toBe(2);
  });
});

describe("天気を取り直す", () => {
  test("新しくても取り直し、次からはそれを返す", async () => {
    await room.weather();
    room.becomes({ kind: "rain", label: "雨" });
    expect(await room.refreshed()).toMatchObject({ label: "雨" });
    expect(await room.weather()).toMatchObject({ label: "雨" });
    expect(room.fetched).toBe(2);
  });
});

describe("天気が取れない", () => {
  test("1度も取れていなければ、天気は無いと返す", async () => {
    room.goesDown();
    expect(await room.weather()).toBeNull();
    expect(await room.refreshed()).toBeNull();
  });

  test("前に取れていれば、前のものだと分かるようにして返す", async () => {
    await room.weather();
    room.goesDown();
    room.wait(60);
    const old = { temperature: 8.4, fetchedAt: "2026-12-24T12:00:00.000Z" };
    expect(await room.weather()).toMatchObject({ ...old, stale: true });
    expect(await room.refreshed()).toMatchObject({ ...old, stale: true });
  });

  test.each([
    ["空の天気", { temperature: null, forecast: [] }],
    ["契約と違う形の天気", { sunrise: "6時47分" }],
  ])("%sは、取れなかったことにする", async (_, broken) => {
    room.becomes(broken);
    expect(await room.weather()).toBeNull();
  });

  test("理由を記録に残す", async () => {
    room.goesDown();
    await room.weather();
    expect(log).toHaveBeenCalledWith(
      "天気を取れなかった",
      new Error("つながらない"),
    );
  });
});

test("契約と違う要求は断る", async () => {
  const answer: unknown = await room.actions
    .getWeather("天気")
    .catch((error: unknown) => error);
  expect(answer).toBeInstanceOf(InvalidRequest);
});
