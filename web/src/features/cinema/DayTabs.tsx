import { japanTime } from "../../components/japan-time";

interface Props {
  dates: string[];
  chosen: string;
  onChoose: (date: string) => void;
}

/** 見る日を選ぶボタン。金曜は、夕方からの回だけが並ぶので「夜」を付ける。 */
export function DayTabs({ dates, chosen, onChoose }: Props) {
  return (
    <div
      role="group"
      aria-label="見る日"
      className="mt-6 grid grid-cols-4 gap-2"
    >
      {dates.map((date) => {
        const { weekday } = japanTime(new Date(`${date}T00:00:00+09:00`));
        const [, month, day] = date.split("-").map(Number);
        return (
          <button
            key={date}
            type="button"
            aria-pressed={date === chosen}
            onClick={() => {
              onChoose(date);
            }}
            className="border-line hover:bg-surface-raised aria-pressed:bg-ink min-h-14 rounded-2xl border transition-colors aria-pressed:text-black"
          >
            <span className="font-display block text-xs">
              {month}/{day}
            </span>
            <span className="block font-bold">
              {weekday}
              {weekday === "金" && "夜"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
