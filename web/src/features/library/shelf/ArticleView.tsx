import { LineIcon } from "../../../components/LineIcon";
import { useRoomHost } from "../../../host/room-host";
import { ArticleActions } from "./ArticleActions";
import { ArticleBody } from "./ArticleBody";
import { ArticleFacts } from "./ArticleFacts";
import { Retry } from "../Retry";
import { useArticle } from "../use-library";

interface Props {
  id: number;
  /** 棚に戻る */
  onDone: () => void;
}

/** 開いた記事。本文と、出典へのリンクがある。下で、未読に戻したり棚から外したりできる。 */
export function ArticleView({ id, onDone }: Props) {
  const words = useRoomHost().contents.words.library;
  const { data, isFetching, refetch } = useArticle(id);
  const article = data?.article;

  const insteadOfBody = isFetching ? (
    <p className="text-ink-dim py-10 text-center text-sm">
      {words.bodyLoading}
    </p>
  ) : (
    <Retry message={words.bodyUnavailable} onRetry={refetch} />
  );
  if (!article) return insteadOfBody;

  const { title, summary, body, bodyKind, sourceUrl } = article;
  return (
    <>
      <article className="pt-4">
        <ArticleFacts article={article} />
        <h1 className="mt-3 text-2xl leading-snug font-bold">{title}</h1>
        <p className="text-ink-dim mt-4 leading-loose">{summary}</p>
        {bodyKind &&
          (body ? <ArticleBody kind={bodyKind} text={body} /> : insteadOfBody)}
        <a
          href={sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline underline-offset-4"
        >
          出典を読む
          <LineIcon
            path="M13 5h6v6M19 5l-9 9M17 14v5H5V7h5"
            className="size-4"
          />
        </a>
        <p className="text-ink-dim text-xs break-all">{sourceUrl}</p>
      </article>
      <ArticleActions id={id} onDone={onDone} />
    </>
  );
}
