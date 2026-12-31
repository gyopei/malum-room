import { ScrollPage } from "../../components/ScrollPage";
import { Program } from "../../features/cinema/Program";

/** 映画館。お気に入りの館の、この週末の上映を見る。 */
export function CinemaPage({ onLeave }: { onLeave: () => void }) {
  return (
    <ScrollPage back="部屋に戻る" onBack={onLeave}>
      <h1 className="sr-only">映画館</h1>
      <Program />
    </ScrollPage>
  );
}
