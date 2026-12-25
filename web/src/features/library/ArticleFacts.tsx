import type { Article } from "../../../../contract/library";

const kinds = { digest: "詳訳", guide: "日本語記事" };

/** 分類、出典、出典の日付、本文の種類。分からないものは出さない。 */
export function ArticleFacts({ article }: { article: Article }) {
  const { category, sourceName, publishedAt, bodyKind } = article;
  const facts = [category, sourceName, publishedAt && dateLabel(publishedAt)];
  return (
    <span className="text-ink-dim flex flex-wrap items-center gap-2 text-xs">
      {facts.filter(Boolean).join(" · ")}
      {bodyKind && (
        <span className="border-line rounded-full border px-1.5 py-0.5">
          {kinds[bodyKind]}
        </span>
      )}
    </span>
  );
}

/** 「2026-12-01」で始まる日付は「2026/12/1」と書く。ほかの書き方なら、出典のまま出す。 */
function dateLabel(written: string): string {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)/.exec(written) ?? [];
  return year ? `${year}/${Number(month)}/${Number(day)}` : written;
}
