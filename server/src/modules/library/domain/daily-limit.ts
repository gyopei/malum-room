const HOUR = 60 * 60 * 1000;

/** 1日に集めてくる記事の数。多すぎると、読む人が疲れる。 */
export const DAILY_MAX = 3;

/** 日本時間で、その日が始まった時刻。 */
export function startOfDay(now: Date): Date {
  const sinceMidnight = (now.getTime() + 9 * HOUR) % (24 * HOUR);
  return new Date(now.getTime() - sinceMidnight);
}
