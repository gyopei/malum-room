import { createContext, use, type ReactNode } from "react";
import type { RoomActions } from "../../../contract/actions";
import type { WeatherKind } from "../../../contract/weather";

/** 画面が、動かす場所から受け取るもの。 */
export interface RoomHost {
  /** アクションの呼び方。運び方は、動かす場所ごとに違う */
  actions: ScreenActions;
  contents: RoomContents;
}

/** 画面が使うアクション。ここに無いものは、画面の外からだけ呼ばれる。 */
export type ScreenActions = Pick<
  RoomActions,
  | "getWeather"
  | "refreshWeather"
  | "getNotifications"
  | "markNotificationRead"
  | "markAllNotificationsRead"
  | "deleteNotification"
  | "getLibrary"
  | "getArticle"
  | "markRead"
  | "deleteArticle"
  | "saveProfile"
  | "collectNews"
  | "getChat"
  | "sendChatMessage"
  | "getFeedback"
  | "getShowings"
  | "collectShowings"
>;

/** 部屋の中身。絵、名前、セリフ、口調、地名は、ここだけから入る。 */
export interface RoomContents {
  character: {
    name: string;
    picture: Picture;
    /** 本を差し出している絵。図書館に、読んでいない記事があるときに出す */
    offering: Picture;
    /** 話しているときの絵。どれも、隣に名前か文が付くので、説明は要らない */
    talking: {
      /** 顔。図書館の右下にあるボタンと、会話の見出しに、丸く切り抜いて出す */
      face: string;
      /** 返事を考えている */
      thinking: string;
      /** 反応を書き留めている */
      noting: string;
    };
    /** 開いたときに出ている一言 */
    greeting: string;
    /** つつかれるたびに、前から順に出すセリフ */
    linesFor: (scene: Scene) => string[];
  };
  /** 部屋の絵 */
  backdrop: string;
  /** 天気に添える地名 */
  placeName: string;
  words: RoomWords;
}

export interface Picture {
  src: string;
  /** 絵を見られない人に、絵の代わりに伝える説明 */
  alt: string;
}

/** 使う人に話しかける文。ボタンや項目の名前は、どの部屋でも同じなので入れない。 */
export interface RoomWords {
  weather: {
    /** 天気が届くのを待っている */
    loading: (placeName: string) => string;
    /** 天気が分からない */
    unavailable: string;
    /** 取り直しを待っている。ボタンの中に出る */
    refreshing: string;
    /** 取り直したが、取れなかった */
    refreshFailed: string;
    /** 取り直せず、前の天気を出している。取った時刻の後ろに付く */
    stale: string;
  };
  /** 届いた通知の一覧 */
  notifications: {
    /** 1件も無い。大きく出る */
    empty: string;
    /** 1件も無いときに、何が届くところかを教える */
    emptyGuide: string;
    /** 読んだことにできない */
    markReadFailed: string;
    /** 消せない */
    deleteFailed: string;
  };
  library: {
    /** 棚が届くのを待っている */
    loading: string;
    /** 棚を開けない */
    unavailable: string;
    /** 棚に1冊も無い。棚のいちばん上に、大きく出る */
    empty: string;
    /** 棚に1冊も無いときに、「集めてくる」を押せばよいことと、感想を話すと選び方に生きることを教える */
    emptyGuide: string;
    /** 棚の記事を全部読んだ。棚のいちばん上に、大きく出る */
    allRead: string;
    /** 記事の本文が届くのを待っている */
    bodyLoading: string;
    /** 記事の本文を開けない */
    bodyUnavailable: string;
    /** 記事を、読んでいないことに戻せない */
    markUnreadFailed: string;
    /** 記事を棚から外してよいかを聞く。「外す」と「やめる」のボタンが後ろに付く */
    confirmRemoval: string;
    /** 記事を棚から外せない */
    removeFailed: string;
  };
  /** 棚の「集めてくる」と、その様子 */
  collecting: {
    /** 集めている。ボタンの中に出る */
    running: string;
    /** 集めている間、ボタンの下に出る */
    runningNote: string;
    /** 今日の分がもう並んでいるので、集めない */
    capped: string;
    /** 集め始められない */
    notStarted: string;
    /** 前に集めたとき、うまくいかなかった。棚の記事は減っていない */
    failed: string;
  };
  /** キャラクターとの会話 */
  chat: {
    /** 前の会話が届くのを待っている */
    loading: string;
    /** 前の会話を開けない */
    unavailable: string;
    /** まだ何も話していないときに、記事について話しかけてもらう */
    aboutArticle: string;
    /** まだ何も話していないときに、図書館について話しかけてもらう */
    aboutLibrary: string;
    /** 書く欄が空のときに、中に薄く出る */
    placeholder: string;
    /** 返事を考えている */
    thinking: string;
    /** 言われたことを、反応として記録した */
    recorded: string;
    /** 返事をもらえない。書いたものは、欄に戻してある */
    failed: string;
  };
  /** キャラクターに、声で話しかけるところ */
  voice: {
    /** 聞いている。もう一度マイクを押すと終わることと、確かめてから送ることを教える */
    listening: string;
    /** 声を使えない端末。文字で書いてもらう */
    unsupported: string;
    /** マイクを許していない。どこで許すかを教える */
    notAllowed: string;
    /** 聞き取れない */
    failed: string;
  };
  /** 関心プロファイルを書く画面 */
  profile: {
    /** 「集めるもの」が空のまま、保存しようとした */
    interestsMissing: string;
    /** 保存を待っている。ボタンの中に出る */
    saving: string;
    /** 保存した */
    saved: string;
    /** 保存できない。書いたものは、欄に残っている */
    saveFailed: string;
  };
  /** 関心プロファイルの下の「反応の集計」 */
  feedback: {
    /** 集計が届くのを待っている */
    loading: string;
    /** 集計を開けない */
    unavailable: string;
    /** まだ1件も無い。感想を話すと残ることを教える */
    empty: string;
  };
  cinema: {
    /** 上映の一覧が届くのを待っている */
    loading: string;
    /** 上映の一覧を開けない */
    unavailable: string;
    /** お気に入りの映画館が、まだ1館も無い。入れ方を教える */
    noTheatres: string;
    /** 集めている。ボタンの中に出る */
    running: string;
    /** 集めている間、ボタンの下に出る */
    runningNote: string;
    /** 集め始められない館がある */
    notStarted: string;
    /** その日に、1館の上映が並んでいない理由。uncollected は、過ぎてしまって、もう集められない日にも出る */
    none: (theatre: string) => string;
    unannounced: (theatre: string) => string;
    uncollected: (theatre: string) => string;
    /** 1度も読み取れていない。その館の公式のページを見てもらう */
    unreadable: (theatre: string) => string;
    /** 新しいものを読み取れず、前に集めた分を出している。上映が無いか、まだ発表が無かったなら、その文が続く。最後に、集めた時刻が付く */
    outdated: (theatre: string) => string;
  };
}

/** セリフを選ぶときの、部屋の様子。 */
export interface Scene {
  /** 日本時間の 0〜23 時 */
  hour: number;
  weather: WeatherKind | null;
  /** 読んでいない通知がある */
  hasUnread: boolean;
}

const HostContext = createContext<RoomHost | null>(null);

export function RoomHostProvider(props: {
  host: RoomHost;
  children: ReactNode;
}) {
  return <HostContext value={props.host}>{props.children}</HostContext>;
}

export function useRoomHost(): RoomHost {
  const host = use(HostContext);
  if (!host) throw new Error("RoomHostProvider の中で使う");
  return host;
}
