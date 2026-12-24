import { describe, expect, test } from "bun:test";
import {
  isBlank,
  isFresh,
  tidy,
} from "../src/modules/weather/domain/weather-rules";
import { report } from "./room";

const at = (time: string) => new Date(`2026-12-24T${time}+09:00`);
const days = (...dates: string[]) =>
  dates.map((date) => ({ date, high: 10, low: 1, precipChance: null }));

describe("取り直すかどうか", () => {
  test.each([
    ["21:00:00", true],
    ["21:59:59", true],
    ["22:00:00", false],
  ])("21時に取った天気は、%s に新しいか: %p", (now, fresh) => {
    expect(isFresh(at("21:00:00"), at(now))).toBe(fresh);
  });
});

describe("天気が分からなかったとみなすか", () => {
  test.each([
    ["気温も予報も無い", { temperature: null, forecast: [] }, true],
    ["予報だけある", { temperature: null }, false],
    ["気温だけある", { forecast: [] }, false],
  ])("%s", (_, missing, blank) => {
    expect(isBlank({ ...report, ...missing })).toBe(blank);
  });
});

describe("予報", () => {
  const forecast = days(
    "2026-12-23",
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
    "2026-12-27",
    "2026-12-28",
  );

  test.each([
    ["日本時間で日付が変わる直前", "23:59:59", "2026-12-24", "2026-12-27"],
    ["日本時間で0時を過ぎたら", "24:00:00", "2026-12-25", "2026-12-28"],
  ])("今日から4日分にする: %s", (_, time, first, last) => {
    const dates = tidy({ ...report, forecast }, at(time)).forecast.map(
      ({ date }) => date,
    );
    expect(dates).toHaveLength(4);
    expect([dates.at(0), dates.at(-1)]).toEqual([first, last]);
  });

  test("最高と最低が無ければ、今日の予報から補う", () => {
    const now = at("21:00:00");
    const missing = { ...report, high: null, low: null, forecast };
    expect(tidy(missing, now)).toMatchObject({ high: 10, low: 1 });
    expect(tidy({ ...missing, low: 5 }, now)).toMatchObject({
      high: 10,
      low: 5,
    });
    expect(
      tidy({ ...missing, forecast: days("2026-12-25") }, now),
    ).toMatchObject({ high: null, low: null });
  });
});
