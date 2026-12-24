import { createContext, use, type ReactNode } from "react";
import type { RoomActions } from "../../../contract/actions";
import type { WeatherKind } from "../../../contract/weather";

/** 画面が、動かす場所から受け取るもの。 */
export interface RoomHost {
  /** アクションの呼び方。運び方は、動かす場所ごとに違う */
  actions: RoomActions;
  contents: RoomContents;
}

/** 部屋の中身。絵、名前、セリフ、地名は、ここだけから入る。 */
export interface RoomContents {
  character: {
    name: string;
    picture: { src: string; alt: string };
    /** 開いたときに出ている一言 */
    greeting: string;
    /** つつかれるたびに、前から順に出すセリフ */
    linesFor: (scene: Scene) => string[];
  };
  /** 部屋の絵 */
  backdrop: string;
  /** 天気に添える地名 */
  placeName: string;
}

/** セリフを選ぶときの、部屋の様子。 */
export interface Scene {
  /** 日本時間の 0〜23 時 */
  hour: number;
  weather: WeatherKind | null;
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
