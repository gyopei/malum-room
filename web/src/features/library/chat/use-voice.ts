import { useEffect, useRef, useState } from "react";

/** ブラウザの、声を文字にする機能のうち、使うところ。TypeScript の型には、まだ無い。 */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  }
}

export type VoiceState = "idle" | "listening" | "notAllowed" | "failed";

/**
 * 話した言葉を、文字にする。声の扱いはブラウザに任せる。ブラウザによっては、声がその会社のサーバーへ送られる。
 * `onHeard` には、話し始めてから聞き取った文の全部を、増えるたびに渡す。
 */
export function useVoice() {
  const [state, setState] = useState<VoiceState>("idle");
  const current = useRef<Recognition>(null);

  /** 聞くのをやめ、まだ届いていない言葉は捨てる。 */
  const drop = () => {
    release(current.current);
    current.current = null;
    setState("idle");
  };

  useEffect(
    () => () => {
      release(current.current);
    },
    [],
  );

  return {
    state,
    isSupported: findRecognition() !== undefined,
    drop,
    start: (onHeard: (text: string) => void) => {
      const Recognition = findRecognition();
      if (!Recognition) return;
      release(current.current);
      const recognition = new Recognition();
      current.current = recognition;
      recognition.lang = "ja-JP";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = ({ results }) => {
        onHeard(
          joinHeard(
            Array.from(results, (result) => result[0]?.transcript ?? ""),
          ),
        );
      };
      recognition.onerror = ({ error }) => {
        // 何も言わなかったときは、失敗ではない
        if (error === "no-speech" || error === "aborted") return;
        const isRefused =
          error === "not-allowed" || error === "service-not-allowed";
        setState(isRefused ? "notAllowed" : "failed");
      };
      recognition.onend = () => {
        setState((now) => (now === "listening" ? "idle" : now));
      };
      try {
        recognition.start();
        setState("listening");
      } catch {
        setState("failed");
      }
    },
    /** 話し終えた。最後の言葉は、この後に届く。終わりの知らせが来ないブラウザがあるので、待たない。 */
    finish: () => {
      current.current?.stop();
      setState("idle");
    },
  };
}

function findRecognition() {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function release(recognition: Recognition | null) {
  if (!recognition) return;
  recognition.onresult = null;
  recognition.onerror = null;
  recognition.onend = null;
  recognition.abort();
}

/**
 * 聞き取った結果をつなげる。Android のブラウザは、1つの発言を「空の」「空の話」のように伸ばしながら、
 * 別々の結果として届けてくる。次の結果に含まれているものは飛ばす。
 */
export function joinHeard(results: string[]): string {
  return results
    .filter((text, index) => !results[index + 1]?.startsWith(text))
    .join("");
}
