import { describe, expect, test } from "bun:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Article } from "../../contract/library";
import { ArticleCard } from "../src/features/library/ArticleCard";
import { ArticleFacts } from "../src/features/library/ArticleFacts";
import { ArticleText } from "../src/features/library/ArticleText";

/** 見た目の指定を除いた HTML。 */
function html(node: ReactNode): string {
  return renderToStaticMarkup(node).replaceAll(/ class="[^"]*"/g, "");
}

describe("本文", () => {
  test("空行で段落、## で見出し、- で箇条書き、** で強調になる", () => {
    const text =
      "はじめの\n段落\n\n## **大事な**見出し\n \n- 1つ目\n- **2つ目**\n\n\nおわり";
    expect(html(<ArticleText text={text} />)).toBe(
      [
        "<p>はじめの\n段落</p>",
        "<h3><strong>大事な</strong>見出し</h3>",
        "<ul><li>1つ目</li><li><strong>2つ目</strong></li></ul>",
        "<p>おわり</p>",
      ].join(""),
    );
  });

  test("決めていない書き方は、文字のまま出す", () => {
    const text =
      "# 見出し\n- 途中の行\n\n[名前](https://example.com)\n\n<b>太字</b>";
    expect(html(<ArticleText text={text} />)).toBe(
      [
        "<p># 見出し\n- 途中の行</p>",
        "<p>[名前](https://example.com)</p>",
        "<p>&lt;b&gt;太字&lt;/b&gt;</p>",
      ].join(""),
    );
  });
});

describe("記事に添えること", () => {
  const article: Article = {
    id: 1,
    title: "題",
    summary: "要約",
    bodyKind: null,
    whyItMatters: "",
    category: "読みもの",
    sourceName: "",
    sourceUrl: "https://example.com/1",
    publishedAt: null,
    origin: "manual",
    collectedAt: "2026-12-24T12:00:00.000Z",
    readAt: null,
  };
  const facts = (change: Partial<Article>) =>
    html(<ArticleFacts article={{ ...article, ...change }} />);

  test("分類、出典、日付、本文の種類を並べ、分からないものは出さない", () => {
    expect(
      facts({
        sourceName: "見本新聞",
        publishedAt: "2026-12-01",
        bodyKind: "guide",
      }),
    ).toBe(
      "<span>読みもの · 見本新聞 · 2026/12/1<span>日本語記事</span></span>",
    );
    expect(facts({})).toBe("<span>読みもの</span>");
  });

  test("日付に時刻が付いていれば除き、違う書き方なら、出典のまま出す", () => {
    const dated = (publishedAt: string) => facts({ publishedAt });
    expect(dated("2026-12-20T09:00:00Z")).toBe(
      "<span>読みもの · 2026/12/20</span>",
    );
    expect(dated("2026年12月")).toBe("<span>読みもの · 2026年12月</span>");
  });

  test("棚では、並んだ日と時刻を日本時間で添える", () => {
    const collectedAt = "2026-12-31T15:05:00.000Z";
    expect(
      html(
        <ArticleCard
          article={{ ...article, collectedAt }}
          onOpen={() => undefined}
        />,
      ),
    ).toContain("<span>1/1 00:05 に並んだ</span>");
  });
});
