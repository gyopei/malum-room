import { useState } from "react";
import { Retry } from "../../components/Retry";
import { useRoomHost } from "../../host/room-host";
import { CollectShowings } from "./CollectShowings";
import { DayTabs } from "./DayTabs";
import { ProgramHeading } from "./ProgramHeading";
import { ShowingRow } from "./ShowingRow";
import { TheatreNotes } from "./TheatreNotes";
import { useShowings } from "./use-showings";

/** この週末の上映。日付を選ぶと、その日の回が、始まる時刻の順に並ぶ。 */
export function Program() {
  const words = useRoomHost().contents.words.cinema;
  const { data, isFetching, refetch } = useShowings();
  const [chosen, setChosen] = useState<string | null>(null);

  if (!data) {
    return isFetching ? (
      <p className="text-ink-dim py-10 text-center text-sm">{words.loading}</p>
    ) : (
      <Retry message={words.unavailable} onRetry={refetch} />
    );
  }

  const { theatres, days, today } = data;
  const day =
    days.find(({ date }) => date === chosen) ??
    // 選ぶまでは、今日か、これから来るいちばん近い日を出す
    days.find(({ date }) => date >= today);

  return (
    <>
      <ProgramHeading />
      {theatres.length === 0 ? (
        <p className="mt-14 text-center leading-relaxed text-balance">
          {words.noTheatres}
        </p>
      ) : (
        day && (
          <>
            <CollectShowings
              isCollecting={theatres.some(({ status }) => status.running)}
            />
            <DayTabs
              dates={days.map(({ date }) => date)}
              chosen={day.date}
              onChoose={setChosen}
            />
            <TheatreNotes day={day} theatres={theatres} />
            {day.showings.length > 0 && (
              <ol
                aria-label="上映"
                className="border-line divide-line mt-4 divide-y border-y"
              >
                {day.showings.map((showing, index) => (
                  // 同じ館の同じ時刻に、同じ作品が2つのスクリーンで始まることがある
                  <li key={index}>
                    <ShowingRow
                      showing={showing}
                      theatre={
                        theatres.find(({ id }) => id === showing.theatreId)
                          ?.name ?? ""
                      }
                    />
                  </li>
                ))}
              </ol>
            )}
          </>
        )
      )}
    </>
  );
}
