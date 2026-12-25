import type { Article } from "../../../../contract/library";
import { useRoomHost } from "../../host/room-host";
import { ArticleCard } from "./ArticleCard";
import { Retry } from "./Retry";
import { useMarkRead, useShelf } from "./use-library";

/** 棚。開いた記事は、読んだことになる。 */
export function Shelf({ onOpen }: { onOpen: (id: number) => void }) {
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
  return (
    <ShelvedArticles
      {...data}
      onOpen={({ id, readAt }) => {
        if (readAt === null) markRead({ id, read: true });
        onOpen(id);
      }}
    />
  );
}

interface Props {
  unread: Article[];
  read: Article[];
  onOpen: (article: Article) => void;
}

/** 棚に並んだ記事。読んでいないものが上、読んだものが下。 */
function ShelvedArticles({ unread, read, onOpen }: Props) {
  const { character, words } = useRoomHost().contents;
  const cards = (articles: Article[]) =>
    articles.map((article) => (
      <li key={article.id}>
        <ArticleCard
          article={article}
          onOpen={() => {
            onOpen(article);
          }}
        />
      </li>
    ));

  return (
    <>
      <div className="flex items-end justify-between gap-4 pt-3">
        <p className="font-display text-3xl">
          {unread.length > 0
            ? `未読 ${unread.length}冊`
            : read.length > 0
              ? words.library.allRead
              : words.library.empty}
        </p>
        {unread.length > 0 ? (
          <img
            {...character.offering}
            className="border-line size-28 shrink-0 rounded-2xl border object-cover"
          />
        ) : (
          <img
            {...character.picture}
            className="h-28 shrink-0 [image-rendering:var(--room-image-rendering)]"
          />
        )}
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
