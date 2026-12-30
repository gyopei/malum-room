import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { FeedbackEntry } from "../../contract/feedback";
import { FeedbackCard } from "../src/features/library/interests/FeedbackCard";

/** タグを除いた文字。 */
function text(change: Partial<FeedbackEntry>): string {
  const entry: FeedbackEntry = {
    id: 1,
    articleId: 1,
    articleTitle: "記事1",
    category: "空",
    sourceUrl: "https://example.com/1",
    rating: null,
    comment: "図がほしい",
    inputMethod: "text",
    createdAt: "2026-12-24T12:05:00.000Z",
    ...change,
  };
  return renderToStaticMarkup(<FeedbackCard entry={entry} />)
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

test("反応には、分類、日本時間での時刻、記事の題、記録した文が出る。声で言ったなら、そう分かる", () => {
  expect(text({})).toBe("空 12/24 21:05 記事1 図がほしい");
  expect(text({ inputMethod: "voice" })).toBe(
    "空 12/24 21:05 音声 記事1 図がほしい",
  );
});

test("記録した文が無ければ、好みが出る", () => {
  const rated = (rating: FeedbackEntry["rating"]) =>
    text({ rating, comment: "" });
  expect(rated("interested")).toBe("空 12/24 21:05 記事1 興味あり");
  expect(rated("not_interested")).toBe("空 12/24 21:05 記事1 興味なし");
});
