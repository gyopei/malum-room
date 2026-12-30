import type { CollectedShowing, Showing } from "../../../../../contract/cinema";
import { webUrl } from "../../../../../contract/web-url";
import { isFriday } from "./weekend";

/** 上映1回と、舞台挨拶の付く回かどうか。 */
export type StoredShowing = Showing & { isStageGreeting: boolean };

/** 金曜の「夜」が始まる時刻。仕事や学校の後に行ける回だけにする。 */
const EVENING = "17:00";

/** 集めてきた上映を、残す形に直す。 */
export function arrange(
  { listedTitle, isStageGreeting, url, ...given }: CollectedShowing,
  theatreUrl: string,
): StoredShowing {
  const startsAt = countFromMorning(given.startsAt);
  const endsAt = given.endsAt && countFromMorning(given.endsAt);
  return {
    ...given,
    startsAt,
    endsAt: endsAt && endsAt < startsAt ? nextDay(endsAt) : endsAt,
    url: webUrl.safeParse(url).data ?? theatreUrl,
    isStageGreeting: isStageGreeting || /舞台(挨拶|あいさつ)/.test(listedTitle),
  };
}

/** その日に見せる上映と、並べない舞台挨拶の回の数。金曜は、夕方からの回だけを数える。 */
export function shownOn(date: string, showings: StoredShowing[]) {
  const evening = showings.filter(
    ({ startsAt }) => !isFriday(date) || startsAt >= EVENING,
  );
  return {
    showings: evening.filter(({ isStageGreeting }) => !isStageGreeting),
    stageGreetings: evening.filter(({ isStageGreeting }) => isStageGreeting)
      .length,
  };
}

/** 時を2桁にそろえる。朝の5時より前は、前の日の続きとして、24時から数える。 */
function countFromMorning(listed: string): string {
  const time = listed.padStart(5, "0");
  return time < "05:00" ? nextDay(time) : time;
}

function nextDay(time: string): string {
  const [hour, minute] = time.split(":");
  return `${Number(hour) + 24}:${minute}`;
}
