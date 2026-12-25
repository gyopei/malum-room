import type { WeatherKind } from "../../contract/weather";
import type { RoomContents } from "../../web/src/host/room-host";
import characterOffering from "./pictures/character-offering.svg";
import character from "./pictures/character.svg";
import room from "./pictures/room.svg";

/** 見本の中身。ここを差し替えると、別のキャラクターの部屋になる。 */
export const contents: RoomContents = {
  character: {
    name: "みほん",
    picture: {
      src: character,
      alt: "首から札を下げた、白くて丸い生きもの",
    },
    offering: {
      src: characterOffering,
      alt: "開いた本を差し出す、白くて丸い生きもの",
    },
    greeting: "いらっしゃい",
    linesFor: ({ hour, weather }) => [
      ...(weather ? linesAbout[weather] : []),
      greetingAt(hour),
      "わたしは見本だよ",
      "絵もセリフも、差し替えられるんだ",
    ],
  },
  backdrop: room,
  placeName: "見本町",
  words: {
    weather: {
      loading: (placeName) => `${placeName}の天気を見ています`,
      unavailable: "天気を取れませんでした",
      refreshing: "見ています",
      refreshFailed: "取れませんでした。少し待ってから、もう一度押してください",
      stale: "取り直せなかったので、前の天気です",
    },
    library: {
      loading: "棚を開いています",
      unavailable: "棚を開けませんでした",
      empty: "棚はまだ空です",
      allRead: "全部読みました",
      bodyLoading: "本文を開いています",
      bodyUnavailable: "本文を開けませんでした",
      markUnreadFailed: "未読に戻せませんでした",
      confirmRemoval: "本当に外しますか？",
      removeFailed: "棚から外せませんでした",
    },
    profile: {
      interestsMissing: "集めるものを書いてください",
      saving: "保存しています",
      saved: "保存しました。次に集めるときから使います",
      saveFailed: "保存できませんでした",
    },
  },
};

const linesAbout: Record<WeatherKind, string[]> = {
  clear: ["いい天気だね"],
  "partly-cloudy": [],
  cloudy: [],
  rain: ["雨だね。傘ある？"],
  snow: ["雪だ！"],
};

function greetingAt(hour: number): string {
  if (hour >= 5 && hour < 11) return "おはよう";
  if (hour >= 11 && hour < 17) return "こんにちは";
  return "こんばんは";
}
