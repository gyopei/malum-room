import type { NewArticle } from "../../../../../contract/library";
import { withKind } from "../domain/article-body";
import type { Articles } from "../repositories/articles";

interface Tools {
  articles: Articles;
  now: () => Date;
}

/** 記事を棚に並べる。同じ出典の記事があれば、増やさずに書き換える。 */
export async function addArticle(
  { articles, now }: Tools,
  given: NewArticle,
): Promise<{ id: number; added: boolean; updated: boolean }> {
  const { title, summary, category, whyItMatters, sourceName } = given;
  const body = withKind(given.body, given.bodyKind);

  const revised = await articles.revise(given.sourceUrl, {
    title,
    summary,
    category,
    ...body,
    ...(whyItMatters && { whyItMatters }),
    ...(sourceName && { sourceName }),
    ...(given.publishedAt !== null && { publishedAt: given.publishedAt }),
  });
  if (revised) return { id: revised, added: false, updated: true };

  const id = await articles.add({
    ...given,
    ...(body ?? { body: null, bodyKind: null }),
    origin: "manual",
    collectedAt: now(),
  });
  return { id, added: true, updated: false };
}
