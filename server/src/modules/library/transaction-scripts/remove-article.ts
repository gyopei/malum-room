import type { Articles } from "../repositories/articles";
import type { Chat } from "../repositories/chat";
import type { RecordedFeedback } from "../repositories/feedback";
import { settleIfAllRead } from "./mark-read";

interface Tools {
  articles: Articles;
  chat: Chat;
  feedback: RecordedFeedback;
  /** 記事が並んだことの通知を、読んだことにする */
  settleArrivals: () => Promise<void>;
}

/** 記事を棚から外す。その記事についての会話と反応も消す。 */
export async function removeArticle(
  { articles, chat, feedback, settleArrivals }: Tools,
  id: number,
): Promise<void> {
  // 途中で失敗しても、記事が棚に残っていれば、もう一度外せる
  await chat.removeAbout(id);
  await feedback.removeAbout(id);
  await articles.remove(id);
  await settleIfAllRead({ articles, settleArrivals });
}
