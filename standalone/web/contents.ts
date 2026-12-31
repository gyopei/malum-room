import type { WeatherKind } from "../../contract/weather";
import type { RoomContents } from "../../web/src/host/room-host";
import characterFace from "./pictures/character-face.svg";
import characterNoting from "./pictures/character-noting.svg";
import characterOffering from "./pictures/character-offering.svg";
import characterThinking from "./pictures/character-thinking.svg";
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
    talking: {
      face: characterFace,
      thinking: characterThinking,
      noting: characterNoting,
    },
    greeting: "いらっしゃい",
    linesFor: ({ hour, weather, hasUnread }) => [
      ...(hasUnread ? ["お知らせが届いてるよ"] : []),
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
    notifications: {
      empty: "通知はありません",
      emptyGuide: "新しい記事が並んだことなどが、ここに届きます",
      markReadFailed: "既読にできませんでした。もう一度押してください",
      deleteFailed: "消せませんでした。もう一度押してください",
    },
    library: {
      loading: "棚を開いています",
      unavailable: "棚を開けませんでした",
      empty: "棚はまだ空です",
      emptyGuide:
        "「集めてくる」を押すと、関心に合いそうな記事を探してきます。感想を話すほど、選び方が好みに近づきます",
      allRead: "全部読みました",
      bodyLoading: "本文を開いています",
      bodyUnavailable: "本文を開けませんでした",
      markUnreadFailed: "未読に戻せませんでした",
      confirmRemoval: "本当に外しますか？",
      removeFailed: "棚から外せませんでした",
    },
    collecting: {
      running: "集めています",
      runningNote: "本文まで読んで選ぶので、少し時間がかかります",
      capped: "今日の分は、もう並んでいます。続きは明日にします",
      notStarted:
        "集め始められませんでした。少し待ってから、もう一度押してください",
      failed:
        "前に集めたときは、うまくいきませんでした。棚の記事はそのままです",
    },
    chat: {
      loading: "前の会話を開いています",
      unavailable: "前の会話を開けませんでした",
      aboutArticle: "この記事、どうでしたか？ 質問でも大丈夫です",
      aboutLibrary: "感想でも質問でも、どうぞ",
      placeholder: "感想や質問を書く",
      thinking: "考えています",
      recorded: "記録しました",
      failed: "返事をもらえませんでした。もう一度送ってください",
    },
    voice: {
      listening:
        "聞いています。話し終えたらマイクをもう一度押し、確かめてから送ってください",
      unsupported: "この端末では声を使えません。文字で書いてください",
      notAllowed:
        "マイクを使えません。端末かブラウザの設定で許してから、もう一度押してください",
      failed: "うまく聞き取れませんでした。もう一度マイクを押してください",
    },
    profile: {
      interestsMissing: "集めるものを書いてください",
      saving: "保存しています",
      saved: "保存しました。次に集めるときから使います",
      saveFailed: "保存できませんでした",
    },
    feedback: {
      loading: "数えています",
      unavailable: "反応の集計を開けませんでした",
      empty:
        "まだ記録はありません。右下のボタンから感想を話すと、ここに残ります",
    },
    cinema: {
      loading: "上映の予定を開いています",
      unavailable: "上映の予定を開けませんでした",
      noTheatres:
        "お気に入りの映画館が、まだありません。saveTheatres で入れてください",
      running: "集めています",
      runningNote: "公式のページを読んでいるので、少し時間がかかります",
      notStarted:
        "集め始められない映画館がありました。少し待ってから、もう一度押してください",
      none: (theatre) => `${theatre}の上映はありません`,
      unannounced: (theatre) => `${theatre}の予定は、まだ発表されていません`,
      uncollected: (theatre) => `${theatre}の予定は、集めていません`,
      unreadable: (theatre) =>
        `${theatre}の予定を読み取れませんでした。公式のページを見てください`,
      outdated: (theatre) =>
        `${theatre}の新しい予定を読み取れなかったので、前に集めた分です。`,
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
