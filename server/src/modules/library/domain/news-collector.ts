import type { FeedbackEntry } from "../../../../../contract/feedback";
import type {
  Article,
  CollectStatus,
  Profile,
} from "../../../../../contract/library";

/** 集めてもらうときに伝えること。 */
export interface CollectRequest {
  /** 関心プロファイル。まだ書いていなければ null */
  profile: Profile | null;
  /** 新しい反応から30件まで。新しい順。好みに寄せるために伝える */
  feedback: FeedbackEntry[];
  /** もう棚にある記事。同じ話を選ばないように伝える */
  shelved: Article[];
  /** 今日、あと何件並べられるか */
  max: number;
}

/** 記事の集め役。誰がどう集めるかと、様子をどこに残すかは、動かす場所が決める。集まった記事は、後で `saveCollectedArticles` に渡す。 */
export interface NewsCollector {
  status(): Promise<CollectStatus>;
  /** 集め始めてもらう。終わるのは待たない。頼めなければ、様子に残してから投げる。 */
  start(request: CollectRequest): Promise<CollectStatus>;
  /** 集め終えたことにする。`save` で記事を並べ、できたかどうかを様子に残す。 */
  finish(save: () => Promise<void>): Promise<CollectStatus>;
}
