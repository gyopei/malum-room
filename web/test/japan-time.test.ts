import { expect, test } from "bun:test";
import { japanTime } from "../src/components/japan-time";

test.each([
  [
    "2026-12-24T12:05:09Z",
    {
      day: "12月24日（木）",
      weekday: "木",
      dateTime: "12/24 21:05",
      time: "21:05",
      seconds: "09",
      hour: 21,
    },
  ],
  [
    "2026-12-31T15:00:00Z",
    {
      day: "1月1日（金）",
      weekday: "金",
      dateTime: "1/1 00:00",
      time: "00:00",
      seconds: "00",
      hour: 0,
    },
  ],
])("%s を、日本時間で書く", (iso, written) => {
  expect(japanTime(new Date(iso))).toEqual(written);
});
