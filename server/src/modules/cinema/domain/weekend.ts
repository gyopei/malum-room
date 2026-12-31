const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** 日本時間の、その時刻の日付。 */
export function dateInJapan(time: Date): string {
  return new Date(time.getTime() + 9 * HOUR).toISOString().slice(0, 10);
}

/** 上映を見せる、金曜から月曜までの日付。月曜が終わるまでは同じ週末で、火曜からは次の週末になる。 */
export function weekendOf(now: Date): string[] {
  const today = new Date(dateInJapan(now));
  const weekday = today.getUTCDay();
  // 日曜が0、金曜が5
  const toFriday = weekday >= 2 ? 5 - weekday : -2 - weekday;
  return [0, 1, 2, 3].map((days) =>
    new Date(today.getTime() + (toFriday + days) * DAY)
      .toISOString()
      .slice(0, 10),
  );
}

/** 日付が、週末の始まりの金曜か。 */
export function isFriday(date: string): boolean {
  return new Date(date).getUTCDay() === 5;
}

/** この週末のうち、まだ過ぎていない日付。過ぎた日の予定は、公式のページから消えることがある。 */
export function datesToCollect(now: Date): string[] {
  const today = dateInJapan(now);
  return weekendOf(now).filter((date) => date >= today);
}
