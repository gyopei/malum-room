const format = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** 日本時間での、日付と時刻の書き方。 */
export function japanTime(date: Date) {
  const parts = new Map(
    format.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? "";
  return {
    /** 「12月24日（木）」 */
    day: `${part("month")}月${part("day")}日（${part("weekday")}）`,
    /** 「12/24」 */
    date: `${part("month")}/${part("day")}`,
    /** 「21:05」 */
    time: `${part("hour")}:${part("minute")}`,
    seconds: part("second"),
    hour: Number(part("hour")),
  };
}
