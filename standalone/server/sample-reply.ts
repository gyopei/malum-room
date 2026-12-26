import type { ReplyWriter } from "../../server/src/actions/room-actions";

/** 見本の返事。考えずに、決まったことを言う。好みを表す言葉が入っていれば、感想とみなす。 */
export const sampleReply: ReplyWriter = ({ message, article }) => {
  const rating = ratingIn(message);
  if (rating) {
    return Promise.resolve({
      text: "覚えておくね。次に集めるときに思い出すよ",
      feedback: { rating, comment: message },
    });
  }
  const topic = article ? `「${article.title}」の話だね。` : "";
  return Promise.resolve({
    text: `${topic}わたしは見本だから、決まったことしか言えないんだ`,
    feedback: null,
  });
};

function ratingIn(message: string) {
  if (/いらない|苦手|つまらない/.test(message)) return "not_interested";
  if (/好き|もっと|おもしろい|面白い/.test(message)) return "interested";
  return null;
}
