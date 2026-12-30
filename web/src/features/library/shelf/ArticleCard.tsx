import type { ArticleFeedback } from "../../../../../contract/feedback";
import type { Article } from "../../../../../contract/library";
import { japanTime } from "../../../components/japan-time";
import { ArticleFacts } from "./ArticleFacts";

interface Props {
  article: Article & ArticleFeedback;
  onOpen: () => void;
}

/** 棚に並ぶ1冊。押すと開く。 */
export function ArticleCard({ article, onOpen }: Props) {
  const { dateTime } = japanTime(new Date(article.collectedAt));
  const unread = article.readAt === null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`border-line bg-surface hover:bg-surface-raised block w-full rounded-2xl border p-4 text-left transition-colors ${unread ? "" : "opacity-75"}`}
    >
      <ArticleFacts article={article} marked={unread} />
      <span className="mt-2 block text-lg leading-snug font-bold">
        {article.title}
      </span>
      <span className="text-ink-dim mt-1.5 line-clamp-3 text-sm leading-relaxed">
        {article.summary}
      </span>
      <span className="font-display text-ink-dim mt-3 block text-xs">
        {dateTime} に並んだ
        {article.feedback.length > 0 && ` · 反応 ${article.feedback.length}件`}
      </span>
    </button>
  );
}
