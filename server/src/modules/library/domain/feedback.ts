import type {
  ArticleFeedback,
  FeedbackEntry,
  FeedbackSummary,
} from "../../../../../contract/feedback";

/** 新しい順の反応から、1つの記事への反応を選び出す。 */
export function feedbackOn(
  articleId: number,
  entries: FeedbackEntry[],
): ArticleFeedback {
  const mine = entries.filter((entry) => entry.articleId === articleId);
  const rated = mine.find(({ rating }) => rating !== null);
  return { latestRating: rated?.rating ?? null, feedback: mine.reverse() };
}

/** 新しい順の反応を、全部と、分類ごとに数える。 */
export function summarize(entries: FeedbackEntry[]): FeedbackSummary {
  const categories = new Set(entries.map(({ category }) => category));
  return {
    ...count(entries),
    comments: entries.filter(({ comment }) => comment !== "").length,
    byCategory: [...categories].map((category) => ({
      category,
      ...count(entries.filter((entry) => entry.category === category)),
    })),
  };
}

function count(entries: FeedbackEntry[]) {
  const rated = (rating: FeedbackEntry["rating"]) =>
    entries.filter((entry) => entry.rating === rating).length;
  return {
    total: entries.length,
    interested: rated("interested"),
    notInterested: rated("not_interested"),
  };
}
