import { useEffect, useState } from "react";
import { useRoomHost } from "../../host/room-host";
import { ChatSheet } from "./ChatSheet";

/** 右下にずっとある、キャラクターに話しかけるボタン。`articleId` は、話す記事。null なら、図書館全体の話になる。 */
export function TalkButton({ articleId }: { articleId: number | null }) {
  const { character } = useRoomHost().contents;
  const [isTalking, setIsTalking] = useState(false);
  const isScrolling = useIsScrolling();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsTalking(true);
        }}
        aria-label={`${character.name}に話しかける`}
        className={`bg-surface border-ink/40 fixed right-[max(1rem,calc(50vw-300px))] bottom-[calc(1rem+var(--room-inset-bottom))] size-14 overflow-hidden rounded-full border-2 shadow-[0_12px_28px_rgb(0_0_0/0.6)] duration-300 motion-safe:transition ${isScrolling ? "scale-70 opacity-70" : ""}`}
      >
        <img
          src={character.talking.face}
          alt=""
          draggable={false}
          className="size-full object-cover"
        />
      </button>
      {isTalking && (
        <ChatSheet
          articleId={articleId}
          onClose={() => {
            setIsTalking(false);
          }}
        />
      )}
    </>
  );
}

/** 画面を送っている間と、止まってから少しの間だけ true。 */
function useIsScrolling(): boolean {
  const [isScrolling, setIsScrolling] = useState(false);
  useEffect(() => {
    let settling: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      setIsScrolling(true);
      clearTimeout(settling);
      settling = setTimeout(() => {
        setIsScrolling(false);
      }, 700);
    };
    // scroll は、送られた要素の外へは伝わらない。capture なら、どこが送られても届く
    document.addEventListener("scroll", onScroll, { capture: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      clearTimeout(settling);
    };
  }, []);
  return isScrolling;
}
