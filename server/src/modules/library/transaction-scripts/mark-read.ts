import type { Articles } from "../repositories/articles";

interface Tools {
  articles: Articles;
  /** 記事が並んだことの通知を、読んだことにする */
  settleArrivals: () => Promise<void>;
  now: () => Date;
}

/** 記事を、読んだことにするか、読んでいないことに戻す。 */
export async function markRead(
  tools: Tools,
  { id, read }: { id: number; read: boolean },
): Promise<void> {
  await tools.articles.setReadAt(id, read ? tools.now() : null);
  await settleIfAllRead(tools);
}

/** 読んでいない記事がもう無ければ、記事が並んだことの通知も、読んだことにする。 */
export async function settleIfAllRead({
  articles,
  settleArrivals,
}: Pick<Tools, "articles" | "settleArrivals">): Promise<void> {
  if (!(await articles.hasUnread())) await settleArrivals();
}
