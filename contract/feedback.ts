import { z } from "zod";
import { inputMethod } from "./chat";

const rating = z.enum(["interested", "not_interested"]);

/** 記事や図書館への反応。話しかけられたことのうち、次に集める記事に効く感想だけを記録する。 */
export const feedback = z.object({
  id: z.number(),
  /** 好みのどちらとも言えない希望や指摘なら null */
  rating: rating.nullable(),
  /** 次に記事を集めるときに読む文 */
  comment: z.string(),
  inputMethod,
  createdAt: z.iso.datetime(),
});

/** 記事1件への反応。 */
export const articleFeedback = z.object({
  /** いちばん新しい好み。好みの分かる反応が無ければ null */
  latestRating: rating.nullable(),
  /** 古い順 */
  feedback: z.array(feedback),
});

/** 何への反応かも付けたもの。図書館全体への反応なら、番号は null、出典は空で、題と分類には図書館全体と書く。 */
export const feedbackEntry = feedback.extend({
  articleId: z.number().nullable(),
  articleTitle: z.string(),
  category: z.string(),
  sourceUrl: z.string(),
});

const counts = {
  total: z.number(),
  interested: z.number(),
  notInterested: z.number(),
};

/** 反応の数。 */
export const feedbackSummary = z.object({
  ...counts,
  /** 文の付いた反応の数 */
  comments: z.number(),
  /** 新しい反応があった分類から並べる */
  byCategory: z.array(z.object({ category: z.string(), ...counts })),
});

export type Feedback = z.infer<typeof feedback>;
export type ArticleFeedback = z.infer<typeof articleFeedback>;
export type FeedbackEntry = z.infer<typeof feedbackEntry>;
export type FeedbackSummary = z.infer<typeof feedbackSummary>;
