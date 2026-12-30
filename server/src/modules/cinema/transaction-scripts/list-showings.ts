import type { DayState, ShowingDay } from "../../../../../contract/cinema";
import { shownOn } from "../domain/showings";
import type { ShowingsCollector } from "../domain/showings-collector";
import { dateInJapan, weekendOf } from "../domain/weekend";
import type { Days, StoredDay } from "../repositories/days";
import type { Theatres } from "../repositories/theatres";

interface Tools {
  theatres: Theatres;
  days: Days;
  collector: ShowingsCollector;
  now: () => Date;
}

/** この週末の上映を、日ごとに、館を混ぜて時刻の順に並べる。 */
export async function listShowings({ theatres, days, collector, now }: Tools) {
  const weekend = weekendOf(now());
  const today = dateInJapan(now());
  const stored = await days.list(weekend[0] ?? today);
  const withStatus = await Promise.all(
    (await theatres.list()).map(async (theatre) => ({
      ...theatre,
      status: await collector.status(theatre.id),
    })),
  );

  const arrangeDay = (date: string): ShowingDay => {
    const perTheatre = withStatus.map(({ id: theatreId, status }) => {
      const day = stored.find(
        (day) => day.theatreId === theatreId && day.date === date,
      );
      const shown = shownOn(date, day?.showings ?? []);
      // 集め役が途中で失敗すると、頼んだ日が、全部読み取れていない。過ぎた日は、頼んでいない
      const hasFailed =
        day !== undefined && status.error !== null && date >= today;
      return {
        theatreId,
        stageGreetings: shown.stageGreetings,
        showings: shown.showings.map((showing) => ({ ...showing, theatreId })),
        state: stateOf(day, shown.showings.length),
        isUnreadable: hasFailed || (day?.isUnreadable ?? false),
        collectedAt: day?.collectedAt?.toISOString() ?? null,
      } as const;
    });
    return {
      date,
      showings: perTheatre
        .flatMap(({ showings }) => showings)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      stageGreetings: perTheatre.reduce(
        (total, { stageGreetings }) => total + stageGreetings,
        0,
      ),
      theatres: perTheatre.map(
        ({ theatreId, state, isUnreadable, collectedAt }) => ({
          theatreId,
          state,
          isUnreadable,
          collectedAt,
        }),
      ),
    };
  };
  return { theatres: withStatus, days: weekend.map(arrangeDay), today };
}

function stateOf(day: StoredDay | undefined, shown: number): DayState {
  if (!day?.collectedAt) return "uncollected";
  if (!day.isAnnounced) return "unannounced";
  return shown > 0 ? "showing" : "none";
}
