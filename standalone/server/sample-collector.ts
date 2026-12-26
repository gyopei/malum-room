import type { ActionRequest } from "../../contract/actions";
import type { CollectStatus } from "../../contract/library";
import type { NewsCollector } from "../../server/src/actions/room-actions";

type News = ActionRequest<"saveCollectedArticles">["articles"];

/** 見本の集め役。頼まれると、作りものの記事をすぐに `deliver` で届ける。様子は、立ち上げ直すと忘れる。 */
export function sampleCollector(
  deliver: (articles: News) => Promise<unknown>,
  now: () => Date,
): NewsCollector {
  let status: CollectStatus = { running: false, error: null, asOf: null };
  return {
    status: () => Promise.resolve(status),

    start() {
      status = { ...status, running: true, error: null };
      void deliver(sampleNews);
      return Promise.resolve(status);
    },

    async finish(save) {
      try {
        await save();
        status = { running: false, error: null, asOf: now().toISOString() };
      } catch (error) {
        console.error("集まった記事を並べられなかった", error);
        status = { ...status, running: false, error: "並べられなかった" };
      }
      return status;
    },
  };
}

// どれも作りもの。example.com は、見本に使うために空けてあるドメイン
const sampleNews: News = [
  {
    title: "夜だけ開く植物園で、花の匂いを聞き比べる",
    summary:
      "日が暮れてから咲く花だけを集めた植物園の話。明かりを落とした道を、匂いを頼りに歩く。",
    sections: [
      {
        text: "昼は閉まっている植物園の、夜の歩き方を紹介した記事です。\n\n- 花の名札は、匂いの強い順に並んでいる\n- 風の無い夜は、**入口から3つ目の角**で立ち止まるとよい\n\nどの花がいつ咲くかの表は、出典にあります。",
      },
    ],
    bodyKind: "guide",
    category: "場所",
    sourceName: "見本新聞",
    sourceUrl: "https://example.com/night-garden",
    publishedAt: "2026-12-22",
  },
  {
    title: "駅の古い時計が、毎朝2分だけ遅れる理由",
    summary:
      "寒い朝だけ遅れる大きな時計を、時計屋が1か月かけて調べた。原因は、振り子ではなく壁にあった。",
    sections: [
      {
        text: "駅の時計の遅れを追いかけた、時計屋の日記を紹介する記事です。\n\n- 遅れるのは、冷えこんだ日の朝だけ\n- 時計を外して確かめると、**壁のほうが少し傾いていた**\n\n直すか、そのまま残すかを町の人が話し合う後半は、出典で読めます。",
      },
    ],
    bodyKind: "guide",
    category: "しくみ",
    sourceName: "見本新聞",
    sourceUrl: "https://example.com/station-clock",
    publishedAt: "2026-12-21",
  },
  {
    title: "紙の地図を、もう一度たためるようになる折り方",
    summary:
      "広げた地図が元に戻らないのは、折る順番を忘れるから。山折りを1本だけ覚えればよい、という話。",
    sections: [
      {
        text: "大きな紙の地図を、しわにせずにたたむ方法を紹介した記事です。\n\n- 先に縦の線を全部折り、横は最後にする\n- 覚えるのは、**まん中の山折り1本**だけ\n\n図は出典にあります。手元に古い地図を置いて読むと分かりやすいです。",
      },
    ],
    bodyKind: "guide",
    category: "暮らし",
    sourceUrl: "https://example.com/folding-maps",
  },
];
