import type { Theatre } from "../../../../../contract/cinema";
import type { CollectStatus } from "../../../../../contract/library";

/** 集めてもらうときに伝えること。 */
export interface ShowingsRequest {
  theatre: Theatre;
  /** 集めてほしい日付。「2027-01-08」のような、日本時間の日付 */
  dates: string[];
}

/** 上映の集め役。1館を1つの仕事にするので、様子も館ごとに持つ。誰がどう集めるかは、動かす場所が決める。集まった上映は、後で `saveShowings` に渡す。 */
export interface ShowingsCollector {
  status(theatreId: number): Promise<CollectStatus>;
  /** 集め始めてもらう。終わるのは待たない。頼めなければ、様子に残してから投げる。 */
  start(request: ShowingsRequest): Promise<unknown>;
  /** 集め終えたことにする。`save` で上映を残し、できたかどうかを様子に残す。 */
  finish(theatreId: number, save: () => Promise<void>): Promise<CollectStatus>;
}
