import type { Article } from "../../../../contract/library";
import { LineIcon } from "../../components/LineIcon";
import { useRoomHost } from "../../host/room-host";
import { ArticleCard } from "./ArticleCard";
import { QuietButton } from "./QuietButton";
import { Retry } from "./Retry";
import { ShelfHeading } from "./ShelfHeading";
import { useMarkRead, useShelf } from "./use-library";

interface Props {
  onOpenArticle: (id: number) => void;
  onOpenProfile: () => void;
}

/** 棚。読んでいない記事が上、読んだ記事が下に並ぶ。開いた記事は、読んだことになる。 */
export function Shelf({ onOpenArticle, onOpenProfile }: Props) {
  const words = useRoomHost().contents.words.library;
  const { data, isFetching, refetch } = useShelf();
  const { mutate: markRead } = useMarkRead();

  if (!data) {
    return isFetching ? (
      <p className="text-ink-dim py-10 text-center text-sm">{words.loading}</p>
    ) : (
      <Retry message={words.unavailable} onRetry={refetch} />
    );
  }

  const { unread, read } = data;
  const cards = (articles: Article[]) =>
    articles.map((article) => (
      <li key={article.id}>
        <ArticleCard
          article={article}
          onOpen={() => {
            const { id, readAt } = article;
            if (readAt === null) markRead({ id, read: true });
            onOpenArticle(id);
          }}
        />
      </li>
    ));

  return (
    <>
      <ShelfHeading unread={unread.length} read={read.length} />
      <div className="mt-4">
        <QuietButton onClick={onOpenProfile}>
          <LineIcon
            path="M4 8h9M17 8h3M4 16h3M11 16h9M15 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4"
            className="size-4"
          />
          関心プロファイル
        </QuietButton>
      </div>

      {unread.length > 0 && (
        <ul aria-label="未読" className="mt-6 space-y-3">
          {cards(unread)}
        </ul>
      )}
      {read.length > 0 && (
        <>
          <h2 className="font-display text-ink-dim mt-10">
            読んだもの {read.length}冊
          </h2>
          <ul aria-label="読んだもの" className="mt-3 space-y-3">
            {cards(read)}
          </ul>
        </>
      )}
    </>
  );
}
