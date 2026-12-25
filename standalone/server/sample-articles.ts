import type { ActionRequest, RoomActions } from "../../contract/actions";

/** 棚が空なら、見本の記事を並べる。 */
export async function fillShelf(actions: RoomActions): Promise<void> {
  const { articles } = await actions.getLibrary({ limit: 1 });
  if (articles.length > 0) return;
  for (const article of sampleArticles) await actions.addArticle(article);
}

// どれも作りもの。example.com は、見本に使うために空けてあるドメイン
const sampleArticles: ActionRequest<"addArticle">[] = [
  {
    title: "雲の名前を覚えると、散歩が少し長くなる",
    summary:
      "空を見上げるきっかけになる、10種類の雲の見分け方。形と高さの2つだけを見ればよい、という話。",
    category: "暮らし",
    sourceUrl: "https://example.com/ten-clouds",
  },
  {
    title: "川べりの古い水車小屋が、小さな本屋になった",
    summary:
      "粉をひかなくなって30年たつ水車小屋に、本棚が入った。店番は、近所の人が日替わりで引き受けている。",
    body: "使われなくなった水車小屋を、町の人たちが半年かけて本屋に作り替えた記録です。\n\n- 棚の板は、外した床板を**そのまま使っている**\n- 水車は回るままに残し、店の明かりの電気を作っている\n\n店番を日替わりにした理由と、最初の1か月で困ったことは、出典で読めます。",
    category: "場所",
    sourceName: "見本新聞",
    sourceUrl: "https://example.com/watermill-bookshop",
    publishedAt: "2026-12-18",
  },
  {
    title: "灯台の光は、なぜ遠くまで届くのか",
    summary:
      "小さな明かりを、薄いガラスの輪で束ねて遠くへ送る。200年前の工夫が、いまの灯台にも残っている。",
    body: `## 明かりを大きくしても、遠くへは届かない

灯台の仕事は、嵐の夜に、船から見える光を出し続けることだ。はじめのころの灯台は、火を大きくすることで光を強くしようとした。しかし、火から出る光は四方に広がる。油を2倍燃やしても、沖の船に向かう光は少ししか増えず、残りは空と足もとを照らして消えていた。

## 光を1つの向きに束ねる

広がる光をレンズで集めれば、同じ明かりでも遠くまで届く。困ったのは、レンズの重さだった。大きな明かりを包めるガラスの塊は厚く、重く、光を途中で吸ってしまう。

そこで考えられたのが、レンズの**曲がった表面だけを残す**方法である。光を曲げるのはガラスの表面で、中身の厚みではない。表面を輪に切り分けて段々に並べると、薄いままで、厚いレンズと同じように光を束ねられる。

- 厚みが減るので、軽くなり、光も失われにくい
- 輪を1つずつ作れるので、大きなものでも組み立てられる
- 欠けても、その輪だけを取り替えれば済む

## 回る光は、灯台の名札になる

束ねた光は細いので、そのままでは一方向の船にしか見えない。レンズごとゆっくり回すと、どの船からも、決まった間を置いて光って見える。間の長さは灯台ごとに変えてあり、船乗りは光る間隔を数えて、どの灯台かを見分けた。

## いまも残る工夫

明かりは電気に替わり、位置は衛星から分かるようになった。それでも、段々のレンズは車の明かりや舞台の照明に使われている。筆者は、灯台を訪ねたら、光ではなくガラスを見てほしいと書いている。何が光を遠くへ送っているのかが、昼間でもよく見えるからだ。`,
    category: "しくみ",
    sourceName: "Sample Magazine",
    sourceUrl: "https://example.com/why-lighthouses-reach",
    publishedAt: "2026-12-20",
  },
];
