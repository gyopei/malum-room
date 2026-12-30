import type { BodyKind } from "../../../../../contract/library";
import { ArticleText } from "./ArticleText";

const titles = { digest: "英語記事の詳訳ダイジェスト", guide: "案内" };

/** 記事の本文。何を読んでいるのか分かるように、種類を上に書く。 */
export function ArticleBody({ kind, text }: { kind: BodyKind; text: string }) {
  return (
    <section className="border-line mt-8 border-t pt-6">
      <h2 className="text-sm font-bold">{titles[kind]}</h2>
      <ArticleText text={text} />
    </section>
  );
}
