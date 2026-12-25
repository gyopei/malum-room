import { useEffect, useState } from "react";
import { Sheet } from "../../components/Sheet";
import { useRoomHost } from "../../host/room-host";
import { ChatLog } from "./ChatLog";
import { MessageForm } from "./MessageForm";
import { Retry } from "./Retry";
import { useChat, useSendMessage } from "./use-chat";
import { useArticle } from "./use-library";

interface Props {
  /** 話す記事。図書館全体の話なら null */
  articleId: number | null;
  onClose: () => void;
}

/** キャラクターとの会話。 */
export function ChatSheet({ articleId, onClose }: Props) {
  const { character, words } = useRoomHost().contents;
  const { data, isFetching, refetch } = useChat(articleId);
  const { mutate, variables, isPending, isError } = useSendMessage(articleId);
  const [draft, setDraft] = useState("");
  const { face, thinking, noting } = character.talking;

  // 途中で急に出る絵。先に読んでおかないと、1度目は空の枠が見える
  useEffect(() => {
    for (const picture of [thinking, noting]) new Image().src = picture;
  }, [thinking, noting]);

  const send = () => {
    const message = draft.trim();
    setDraft("");
    mutate(message, {
      onError: () => {
        // 待つ間に次を書いていたら、その前に戻す
        setDraft((next) => (next ? `${message}\n${next}` : message));
      },
    });
  };

  return (
    <Sheet
      title={`${character.name}との会話`}
      tall
      onClose={onClose}
      heading={
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={face}
            alt=""
            className="border-line bg-night size-10 shrink-0 rounded-full border object-cover"
          />
          <div className="min-w-0">
            <h2 className="font-display leading-tight">{character.name}</h2>
            <p className="text-ink-dim truncate text-xs">
              {articleId === null ? (
                "図書館について"
              ) : (
                <AboutArticle id={articleId} />
              )}
            </p>
          </div>
        </div>
      }
    >
      <div className="border-line -mx-5 flex h-full flex-col border-t">
        {data ? (
          <ChatLog
            messages={data.messages}
            sending={isPending ? variables : null}
            opener={
              articleId === null
                ? words.chat.aboutLibrary
                : words.chat.aboutArticle
            }
          />
        ) : (
          <div className="flex-1">
            {isFetching ? (
              <p className="text-ink-dim py-10 text-center text-sm">
                {words.chat.loading}
              </p>
            ) : (
              <Retry message={words.chat.unavailable} onRetry={refetch} />
            )}
          </div>
        )}
        {isError && (
          <p role="alert" className="text-danger px-5 pb-2 text-sm">
            {words.chat.failed}
          </p>
        )}
        <MessageForm
          draft={draft}
          onDraft={setDraft}
          canSend={data !== undefined && !isPending && draft.trim() !== ""}
          onSend={send}
        />
      </div>
    </Sheet>
  );
}

function AboutArticle({ id }: { id: number }) {
  const { data } = useArticle(id);
  return data?.article && `「${data.article.title}」について`;
}
