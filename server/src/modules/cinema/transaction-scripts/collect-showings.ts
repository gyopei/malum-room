import { InvalidRequest } from "../../../../../contract/actions";
import type { CollectedDay, Theatre } from "../../../../../contract/cinema";
import { arrange } from "../domain/showings";
import type { ShowingsCollector } from "../domain/showings-collector";
import { datesToCollect, weekendOf } from "../domain/weekend";
import type { Days } from "../repositories/days";
import type { Theatres } from "../repositories/theatres";

interface Tools {
  theatres: Theatres;
  days: Days;
  collector: ShowingsCollector;
  now: () => Date;
}

/** この週末の上映を、1館ずつ別に、集め始めてもらう。頼めない館があっても、ほかの館には頼む。 */
export async function collectShowings({
  theatres,
  days,
  collector,
  now,
}: Tools) {
  const dates = datesToCollect(now());
  const start = async (theatre: Theatre) => {
    try {
      const { running } = await collector.status(theatre.id);
      if (running) return true;
      // 集め役が途中で失敗しても、日ごとには伝わらない。どの日を頼んだかを、先に残しておく
      for (const date of dates) await days.markAsked(theatre.id, date);
      await collector.start({ theatre, dates });
      return true;
    } catch (error) {
      console.error("上映を集めてもらえなかった", error);
      return false;
    }
  };
  const started: boolean[] = [];
  for (const theatre of await theatres.list()) {
    started.push(await start(theatre));
  }
  return { started: started.every(Boolean) };
}

/** 集まった1館分の上映を、日ごとに入れ替える。頼んだ日のうち、届かなかった日は、読み取れなかったことにする。 */
export async function saveShowings(
  { theatres, days, collector, now }: Tools,
  { theatreId, days: given }: { theatreId: number; days: CollectedDay[] },
) {
  const theatre = (await theatres.list()).find(({ id }) => id === theatreId);
  if (!theatre) throw new InvalidRequest(`映画館 ${theatreId} は無い`);

  const status = await collector.finish(theatreId, async () => {
    for (const { date, isAnnounced, showings } of given) {
      await days.replace({
        theatreId,
        date,
        // 上映が載っているなら、発表はされている
        isAnnounced: isAnnounced || showings.length > 0,
        showings: showings.map((showing) => arrange(showing, theatre.url)),
        collectedAt: now(),
      });
    }
    const arrived = given.map(({ date }) => date);
    for (const date of datesToCollect(now())) {
      if (!arrived.includes(date)) await days.markUnreadable(theatreId, date);
    }
    // 集めている間に火曜になって届いた分も、ここで消える
    const [friday = ""] = weekendOf(now());
    await days.removeBefore(friday);
  });
  return { status };
}
