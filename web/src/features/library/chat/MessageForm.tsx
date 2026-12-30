import type { KeyboardEvent, ReactNode } from "react";
import { MESSAGE_MAX } from "../../../../../contract/chat";
import { LineIcon } from "../../../components/LineIcon";
import { useRoomHost } from "../../../host/room-host";

interface Props {
  /** 書きかけの文 */
  draft: string;
  onDraft: (text: string) => void;
  /** 声で入れるボタン。声を使えない端末では出さない */
  voiceButton: ReactNode;
  canSend: boolean;
  onSend: () => void;
}

/** キャラクターに言うことを書いて送るところ。Enter でも送れる。改行は Shift と Enter。 */
export function MessageForm({
  draft,
  onDraft,
  voiceButton,
  canSend,
  onSend,
}: Props) {
  const { character, words } = useRoomHost().contents;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend();
      }}
      className="border-line flex items-end gap-2 border-t px-4 pt-3"
    >
      {voiceButton}
      <textarea
        aria-label={`${character.name}へのメッセージ`}
        rows={1}
        maxLength={MESSAGE_MAX}
        enterKeyHint="send"
        placeholder={words.chat.placeholder}
        value={draft}
        onChange={(event) => {
          onDraft(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || isConverting(event))
            return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
        className="border-line bg-night placeholder:text-ink-dim field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border px-3.5 py-2.5 leading-relaxed"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="送る"
        className="bg-ink flex size-11 shrink-0 items-center justify-center rounded-full text-black transition-opacity hover:opacity-85 disabled:opacity-40"
      >
        <LineIcon path="M12 19V5M6 11l6-6 6 6" />
      </button>
    </form>
  );
}

/** 漢字への変換に使われたキーか。Safari は、変換を終えた印を先に出してから、確定の Enter を伝えてくる。そのときのキーの番号は 229 になる。 */
function isConverting({ nativeEvent }: KeyboardEvent): boolean {
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}
