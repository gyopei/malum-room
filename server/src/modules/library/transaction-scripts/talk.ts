import { InvalidRequest } from "../../../../../contract/actions";
import type { InputMethod } from "../../../../../contract/chat";
import type { FullArticle } from "../../../../../contract/library";
import type { ReplyWriter } from "../domain/reply-writer";
import type { Articles } from "../repositories/articles";
import type { Chat } from "../repositories/chat";
import type { RecordedFeedback } from "../repositories/feedback";
import type { StoredProfile } from "../repositories/profile";

interface Tools {
  articles: Articles;
  chat: Chat;
  feedback: RecordedFeedback;
  profile: StoredProfile;
  writeReply: ReplyWriter;
  now: () => Date;
}

interface Spoken {
  /** 図書館全体の話なら null */
  articleId: number | null;
  message: string;
  inputMethod: InputMethod;
}

/** キャラクターに話しかけて、返事をもらう。返事をもらえてから、言ったことと一緒に残す。反応なら、それも記録する。 */
export async function talk(
  { articles, chat, feedback, profile, writeReply, now }: Tools,
  { articleId, message, inputMethod }: Spoken,
) {
  const reply = await writeReply({
    message,
    article: await subject(articles, articleId),
    shelved: await articles.list(100),
    history: await chat.list(articleId),
    profile: await profile.read(),
  });
  // 返事を待つ間に、記事が外されているかもしれない
  await subject(articles, articleId);

  const createdAt = now();
  if (reply.feedback) {
    const { rating, comment } = reply.feedback;
    await feedback.add({ articleId, rating, comment, inputMethod, createdAt });
  }
  return chat.add({
    articleId,
    message,
    reply: reply.text,
    recorded: reply.feedback !== null,
    createdAt,
  });
}

/** 話している記事。 */
async function subject(
  articles: Articles,
  id: number | null,
): Promise<FullArticle | null> {
  if (id === null) return null;
  const article = await articles.find(id);
  if (!article) throw new InvalidRequest("その記事は棚に無い");
  return article;
}
