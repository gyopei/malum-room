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
  const time = `${part("hour")}:${part("minute")}`;
  return {
    /** 「12月24日（木）」 */
    day: `${part("month")}月${part("day")}日（${part("weekday")}）`,
    /** 「木」 */
    weekday: part("weekday"),
    /** 「12/24 21:05」 */
    dateTime: `${part("month")}/${part("day")} ${time}`,
    /** 「21:05」 */
    time,
    seconds: part("second"),
    hour: Number(part("hour")),
  };
}
