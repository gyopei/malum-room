import { describe, expect, test } from "bun:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ArticleFeedback } from "../../contract/feedback";
import type { Article } from "../../contract/library";
import { ArticleCard } from "../src/features/library/shelf/ArticleCard";
import { ArticleFacts } from "../src/features/library/shelf/ArticleFacts";
import { ArticleText } from "../src/features/library/shelf/ArticleText";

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

  test("空行が無くても、見出しと箇条書きは、続く文と分かれる", () => {
    const text =
      "前の文\n## 見出し\n次の文\n続き\n- 1つ目\n- 2つ目\n## 続く\n## 見出し";
    expect(html(<ArticleText text={text} />)).toBe(
      [
        "<p>前の文</p>",
        "<h3>見出し</h3>",
        "<p>次の文\n続き</p>",
        "<ul><li>1つ目</li><li>2つ目</li></ul>",
        "<h3>続く</h3>",
        "<h3>見出し</h3>",
      ].join(""),
    );
  });

  test("決めていない書き方は、文字のまま出す", () => {
    const text =
      "# 見出し\n-途中の行\n\n[名前](https://example.com)\n\n<b>太字</b>";
    expect(html(<ArticleText text={text} />)).toBe(
      [
        "<p># 見出し\n-途中の行</p>",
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
      "<span><span>読みもの · 見本新聞 · 2026/12/1</span><span>日本語記事</span></span>",
    );
    expect(facts({})).toBe("<span><span>読みもの</span></span>");
  });

  test("日付に時刻が付いていれば除き、違う書き方なら、出典のまま出す", () => {
    const dated = (publishedAt: string) => facts({ publishedAt });
    expect(dated("2026-12-20T09:00:00Z")).toBe(
      "<span><span>読みもの · 2026/12/20</span></span>",
    );
    expect(dated("2026年12月")).toBe(
      "<span><span>読みもの · 2026年12月</span></span>",
    );
  });

  const card = (change: Partial<Article & ArticleFeedback>) =>
    html(
      <ArticleCard
        article={{ ...article, latestRating: null, feedback: [], ...change }}
        onOpen={() => undefined}
      />,
    );

  test("棚では、並んだ日と時刻を日本時間で添える", () => {
    expect(card({ collectedAt: "2026-12-31T15:05:00.000Z" })).toContain(
      "<span>1/1 00:05 に並んだ</span>",
    );
  });

  test("棚では、反応があれば、その数を添える", () => {
    const reaction = {
      rating: null,
      comment: "図がほしい",
      inputMethod: "text" as const,
      createdAt: "2026-12-24T13:00:00.000Z",
    };
    const feedback = [1, 2].map((id) => ({ id, ...reaction }));
    expect(card({ feedback })).toContain("に並んだ · 反応 2件</span>");
    expect(card({})).not.toContain("反応");
  });

  test("棚では、読んでいない記事にだけ印が付く", () => {
    const mark = "<span></span>読みもの";
    expect(card({ readAt: null })).toContain(mark);
    expect(card({ readAt: "2026-12-24T13:00:00.000Z" })).not.toContain(mark);
  });
});
