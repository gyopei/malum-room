import type { FeedbackEntry } from "../../../../../contract/feedback";
import { japanTime } from "../../../components/japan-time";

const ratings = { interested: "興味あり", not_interested: "興味なし" };

/** 記録した反応1つ。文が無ければ、好みを文の代わりに出す。 */
export function FeedbackCard({ entry }: { entry: FeedbackEntry }) {
  const { articleTitle, category, rating, comment, inputMethod } = entry;
  return (
    <div className="border-line bg-surface rounded-2xl border p-3">
      <p className="text-ink-dim flex flex-wrap gap-2 text-xs">
        <span>{category}</span>
        <span className="font-display">
          {japanTime(new Date(entry.createdAt)).dateTime}
        </span>
        {inputMethod === "voice" && <span>音声</span>}
      </p>
      <p className="mt-1.5 text-sm leading-snug font-bold">{articleTitle}</p>
      <p className="text-ink-dim mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap">
        {comment || (rating && ratings[rating])}
      </p>
    </div>
  );
}
