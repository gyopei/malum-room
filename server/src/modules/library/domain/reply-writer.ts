import type { ChatMessage } from "../../../../../contract/chat";
import type { Feedback } from "../../../../../contract/feedback";
import type {
  Article,
  FullArticle,
  Profile,
} from "../../../../../contract/library";

/** 話しかけられたことと、返事を考えるために渡すもの。どれをどれだけ使うかは、動かす場所が決める。 */
export interface SpokenTo {
  message: string;
  /** 話している記事。図書館全体の話なら null */
  article: FullArticle | null;
  /** 棚にある記事。読んでいないものが上で、どちらも新しく並んだ順 */
  shelved: Article[];
  /** 前の会話。古い順 */
  history: ChatMessage[];
  /** 関心プロファイル。まだ書いていなければ null */
  profile: Profile | null;
}

export interface Reply {
  text: string;
  /** 言われたことが、次に集める記事に効く感想なら、反応として記録する中身。質問や雑談なら null */
  feedback: Pick<Feedback, "rating" | "comment"> | null;
}

/** キャラクターの返事を考える。話し方と、何を反応として記録するかは、動かす場所が決める。考えられなければ投げる。 */
export type ReplyWriter = (spokenTo: SpokenTo) => Promise<Reply>;
