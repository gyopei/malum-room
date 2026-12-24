import type { WeatherKind } from "../../contract/weather";
import type { RoomContents } from "../../web/src/host/room-host";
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
