import {
  newArticle,
  type CollectedArticle,
} from "../../../../../contract/library";
import type { NewNotification } from "../../../../../contract/notifications";
import { arrivalNotice } from "../domain/arrival-notice";
import { lengthProblem, writeBody } from "../domain/article-body";
import { DAILY_MAX, startOfDay } from "../domain/daily-limit";
import type { NewsCollector } from "../domain/news-collector";
import type { Articles } from "../repositories/articles";
import type { RecordedFeedback } from "../repositories/feedback";
import type { StoredProfile } from "../repositories/profile";

interface Tools {
  articles: Articles;
  feedback: RecordedFeedback;
  profile: StoredProfile;
  collector: NewsCollector;
  notify: (notification: NewNotification) => Promise<unknown>;
  now: () => Date;
}

/** 関心に合う記事を、集め始めてもらう。今日の分がもう並んでいれば、頼まない。 */
export async function collectNews(tools: Tools) {
  const { articles, feedback, profile, collector } = tools;
  const max = await remainingToday(tools);
  if (max === 0) {
    return { started: false, capped: true, status: await collector.status() };
  }

  const request = {
    profile: await profile.read(),
    feedback: (await feedback.list()).slice(0, 30),
    shelved: await articles.list(100),
    max,
  };
  try {
    const status = await collector.start(request);
    return { started: true, capped: false, status };
  } catch (error) {
    console.error("記事を集めてもらえなかった", error);
    return { started: false, capped: false, status: await collector.status() };
  }
}

/** 集まった記事を、先に渡されたものから、今日の分に足りるまで並べて、通知を届ける。 */
export async function saveCollectedArticles(
  tools: Tools,
  given: CollectedArticle[],
) {
  const { articles, collector, notify, now } = tools;
  const added: string[] = [];
  const status = await collector.finish(async () => {
    const max = await remainingToday(tools);
    for (const article of given.map(withBody).filter(isShelvable)) {
      if (added.length === max) break;
      const isNew = await articles.addIfNew({
        ...article,
        origin: "collect",
        collectedAt: now(),
      });
      if (isNew) added.push(article.title);
    }
    if (added.length > 0) await notify(arrivalNotice(added));
  });
  return { added: added.length, status };
}

async function remainingToday({ articles, now }: Tools): Promise<number> {
  const collected = await articles.countCollected(startOfDay(now()));
  return Math.max(0, DAILY_MAX - collected);
}

function withBody({ sections, ...article }: CollectedArticle) {
  return { ...article, body: writeBody(sections) };
}

function isShelvable({
  sourceUrl,
  body,
  bodyKind,
}: ReturnType<typeof withBody>): boolean {
  return (
    body !== "" &&
    newArticle.shape.sourceUrl.safeParse(sourceUrl).success &&
    lengthProblem(body, bodyKind) === null
  );
}
