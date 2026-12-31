import type { ComponentProps } from "react";
import { useRoomHost } from "../../../host/room-host";
import { ArticleCard } from "./ArticleCard";
import { CollectNews } from "./CollectNews";
import { Retry } from "../../../components/Retry";
import { ShelfHeading } from "./ShelfHeading";
import { useMarkRead, useShelf } from "../use-library";

interface Props {
  onOpenArticle: (id: number) => void;
  onOpenProfile: () => void;
  /** 開いた記事が、読んだことになった */
  onRead: () => void;
}

/** 棚。読んでいない記事が上、読んだ記事が下に並ぶ。開いた記事は、読んだことになる。 */
export function Shelf({ onOpenArticle, onOpenProfile, onRead }: Props) {
  const words = useRoomHost().contents.words.library;
  const { data, isFetching, refetch } = useShelf();
  const { mutate: markRead } = useMarkRead(onRead);

  if (!data) {
    return isFetching ? (
      <p className="text-ink-dim py-10 text-center text-sm">{words.loading}</p>
    ) : (
      <Retry message={words.unavailable} onRetry={refetch} />
    );
  }

  const { unread, read, status } = data;
  const cards = (articles: ComponentProps<typeof ArticleCard>["article"][]) =>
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
      <CollectNews status={status} onOpenProfile={onOpenProfile} />

      {unread.length + read.length === 0 && (
        <p className="mt-14 text-center leading-relaxed text-balance">
          {words.emptyGuide}
        </p>
      )}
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
