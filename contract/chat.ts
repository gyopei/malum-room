import { z } from "zod";

/** 1回の発言に書ける長さ。 */
export const MESSAGE_MAX = 2000;

/** 会話の中の、発言1つ。 */
export const chatMessage = z.object({
  id: z.number(),
  /** user は部屋を使う人、character は部屋に住むキャラクター */
  role: z.enum(["user", "character"]),
  text: z.string(),
  /** 言われたことを、感想として記録した返事か */
  recorded: z.boolean(),
  createdAt: z.iso.datetime(),
});

/** 発言を、どうやって入れたか。 */
export const inputMethod = z.enum(["voice", "text"]);

export type ChatMessage = z.infer<typeof chatMessage>;
export type InputMethod = z.infer<typeof inputMethod>;
