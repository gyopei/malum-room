import { LineIcon } from "../../../components/LineIcon";
import { useRoomHost } from "../../../host/room-host";
import type { VoiceState } from "./use-voice";

interface ButtonProps {
  isListening: boolean;
  onStart: () => void;
  onFinish: () => void;
}

/** 声で入れ始めて、もう一度押すと終わるボタン。 */
export function VoiceButton({ isListening, onStart, onFinish }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={isListening ? onFinish : onStart}
      aria-label={isListening ? "音声入力を終える" : "音声で入力する"}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full border ${isListening ? "border-accent bg-accent text-white" : "border-line bg-night"}`}
    >
      <LineIcon path="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3" />
    </button>
  );
}

interface NoteProps {
  state: VoiceState;
  isSupported: boolean;
}

/** 聞いていることや、声を使えないときにどうすればよいかを伝える。 */
export function VoiceNote({ state, isSupported }: NoteProps) {
  const words = useRoomHost().contents.words.voice;
  if (!isSupported)
    return (
      <p className="text-ink-dim px-5 pb-2 text-xs">{words.unsupported}</p>
    );
  if (state === "idle") return null;
  if (state === "listening")
    return (
      <p role="status" className="text-ink-dim px-5 pb-2 text-sm">
        {words.listening}
      </p>
    );
  return (
    <p role="alert" className="text-danger px-5 pb-2 text-sm">
      {words[state]}
    </p>
  );
}
