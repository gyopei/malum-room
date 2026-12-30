import { useRoomHost } from "../../../host/room-host";
import { FeedbackCard } from "./FeedbackCard";
import { Retry } from "../../../components/Retry";
import { useFeedback } from "../use-feedback";

/** 記録した反応の数と、新しいものの一覧。 */
export function FeedbackTally() {
  const words = useRoomHost().contents.words.feedback;
  const { data, isFetching, refetch } = useFeedback();
  return (
    <section
      aria-labelledby="feedback-tally"
      className="border-line mt-12 border-t pt-6"
    >
      <h2 id="feedback-tally" className="font-display text-lg">
        反応の集計
      </h2>
      {data ? (
        <>
          <p className="mt-3 text-sm">
            記録した反応{" "}
            <span className="font-display text-base">{data.summary.total}</span>
            件
          </p>
          {data.items.length > 0 ? (
            <>
              <ul
                aria-label="分類ごとの数"
                className="text-ink-dim mt-3 space-y-1.5 text-sm"
              >
                {data.summary.byCategory.map(({ category, total }) => (
                  <li key={category} className="flex justify-between gap-4">
                    <span>{category}</span>
                    <span className="font-display">{total}件</span>
                  </li>
                ))}
              </ul>
              <ul aria-label="新しい反応" className="mt-6 space-y-3">
                {data.items.map((entry) => (
                  <li key={entry.id}>
                    <FeedbackCard entry={entry} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-ink-dim mt-4 text-sm">{words.empty}</p>
          )}
        </>
      ) : isFetching ? (
        <p className="text-ink-dim mt-3 text-sm">{words.loading}</p>
      ) : (
        <Retry message={words.unavailable} onRetry={refetch} />
      )}
    </section>
  );
}
