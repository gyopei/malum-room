import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../../../../contract/chat";
import { useRoomHost } from "../../../host/room-host";

interface Props {
  messages: ChatMessage[];
  /** 送って、返事を待っている発言。待っていなければ null */
  sending: string | null;
  /** まだ何も話していないときに出す、キャラクターからの一言 */
  opener: string;
}

/** これまでの発言。いちばん新しいものが見えるように開く。 */
export function ChatLog({ messages, sending, opener }: Props) {
  return (
    // 並びを逆にした入れ物は、下からの位置を保つ。キーボードが出て低くなっても、いちばん下が見えたままになる
    <div
      role="log"
      className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto px-5"
    >
      <div className="mb-auto space-y-3 py-4">
        {messages.length === 0 && sending === null && (
          <Said by="character" text={opener} />
        )}
        {messages.map(({ id, role, text, recorded }) => (
          <div key={id}>
            <Said by={role} text={text} />
            {recorded && <Recorded />}
          </div>
        ))}
        {sending !== null && <Waiting message={sending} />}
      </div>
    </div>
  );
}

const looks = {
  user: "bg-ink ml-auto rounded-br-sm text-black",
  character: "bg-surface-raised rounded-bl-sm",
};

function Said({ by, text }: { by: ChatMessage["role"]; text: string }) {
  const { character } = useRoomHost().contents;
  return (
    <p
      className={`w-fit max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed break-words whitespace-pre-wrap ${looks[by]}`}
    >
      <span className="sr-only">
        {by === "user" ? "自分" : character.name}:{" "}
      </span>
      {text}
    </p>
  );
}

function Recorded() {
  const { character, words } = useRoomHost().contents;
  return (
    <p className="text-ink-dim mt-1.5 ml-1 flex items-center gap-2 text-xs">
      <img
        src={character.talking.noting}
        alt=""
        className="border-line motion-safe:animate-picture size-9 rounded-lg border object-cover"
      />
      {words.chat.recorded}
    </p>
  );
}

function Waiting({ message }: { message: string }) {
  const { character, words } = useRoomHost().contents;
  const here = useRef<HTMLDivElement>(null);
  // 前の発言を見ているときに送っても、見えるところまで動かす
  useEffect(() => {
    here.current?.scrollIntoView({ block: "end" });
  }, []);
  return (
    <div ref={here} className="scroll-mb-4 space-y-3">
      <div className="opacity-70">
        <Said by="user" text={message} />
      </div>
      <div className="flex items-end gap-2">
        <img
          src={character.talking.thinking}
          alt=""
          className="border-line motion-safe:animate-picture size-16 rounded-2xl border object-cover"
        />
        <p className="bg-surface-raised text-ink-dim rounded-2xl rounded-bl-sm px-3.5 py-2.5 motion-safe:animate-pulse">
          {words.chat.thinking}
        </p>
      </div>
    </div>
  );
}
