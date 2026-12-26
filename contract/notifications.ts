import { z } from "zod";
import { webUrl } from "./web-url";

/** キャラクターや、部屋の機能からの知らせ。 */
export const notification = z.object({
  id: z.number(),
  title: z.string(),
  body: z.string().nullable(),
  /** どこからの通知か。短い名前（図書館など） */
  source: z.string().nullable(),
  /** 押すと開くところ */
  url: webUrl.nullable(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});

/** 届ける通知。題のほかは、無くてもよい。 */
export const newNotification = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(1000).nullable().default(null),
  source: z.string().trim().max(40).nullable().default(null),
  url: webUrl.nullable().default(null),
});

export type Notification = z.infer<typeof notification>;
export type NewNotification = z.infer<typeof newNotification>;
