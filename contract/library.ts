import { z } from "zod";
import { webUrl } from "./web-url";

/** 本文の種類。digest は英語の記事を詳しく訳したもの、guide は日本語の記事の短い案内。 */
export const bodyKind = z.enum(["digest", "guide"]);

/** 棚に並んでいる記事。 */
export const article = z.object({
  id: z.number(),
  title: z.string(),
  /** 棚に出す、2〜3文の要約 */
  summary: z.string(),
  bodyKind: bodyKind.nullable(),
  /** 読む人にとって、なぜ大事か。画面には出さない */
  whyItMatters: z.string(),
  category: z.string(),
  sourceName: z.string(),
  sourceUrl: webUrl,
  /** 出典に書いてあった日付。書き方は出典のまま */
  publishedAt: z.string().nullable(),
  /** collect は集めてきたもの、manual は持ち込まれたもの */
  origin: z.enum(["collect", "manual"]),
  /** 棚に並んだ時刻 */
  collectedAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
});

/** 本文も付けた記事。空行で段落を分ける。`## ` で始まる行は見出し、`- ` で始まる行は箇条書き、`**` で囲むと強調になる。 */
export const fullArticle = article.extend({ body: z.string().nullable() });

/** 棚に並べる記事。 */
export const newArticle = z.object({
  title: z.string().trim().min(1).max(300),
  summary: z.string().trim().min(1).max(2000),
  body: z.string().trim().max(20_000).nullable().default(null),
  /** 言わなければ、本文の長さで決まる */
  bodyKind: bodyKind.nullable().default(null),
  whyItMatters: z.string().trim().max(1000).default(""),
  category: z.string().trim().min(1).max(50).default("その他"),
  sourceName: z.string().trim().max(200).default(""),
  sourceUrl: webUrl,
  publishedAt: z.string().trim().max(50).nullable().default(null),
});

/** 本文のひと区切り。見出しと文を別の欄で受け取り、見出しの付け方を、書く側の約束に頼らない。 */
export const section = z.object({
  /** 見出しの無い区切りなら null */
  heading: z.string().trim().max(300).nullable().default(null),
  /** 見出しに続く文。空行で段落を分ける。箇条書きと強調の書き方は、本文と同じ */
  text: z.string().trim().max(20_000),
});

/** 集めてきた記事。http でない URL や、種類に合わない長さの本文は、ここでは断らずに並べるときに飛ばす。1件のために、ほかの記事まで並ばなくなるのを防ぐ。 */
export const collectedArticle = newArticle.omit({ body: true }).extend({
  /** 本文 */
  sections: z.array(section).max(50),
  bodyKind,
  sourceUrl: z.url().max(2000),
});

/** 記事を集める仕事の様子。 */
export const collectStatus = z.object({
  running: z.boolean(),
  /** うまくいかなかった理由。うまくいっていれば null */
  error: z.string().nullable(),
  /** 前に集め終えた時刻 */
  asOf: z.iso.datetime().nullable(),
});

/** 関心プロファイルの欄1つに書ける長さ。 */
export const PROFILE_TEXT_MAX = 2000;

/** 関心プロファイル。どんな記事を集めるかを、読む人の言葉で書いたもの。 */
export const newProfile = z.object({
  /** 集めるもの */
  interests: z.string().trim().min(1).max(PROFILE_TEXT_MAX),
  /** 避けるもの */
  avoid: z.string().trim().max(PROFILE_TEXT_MAX).default(""),
});

/** 保存した関心プロファイル。 */
export const profile = z.object({
  interests: z.string(),
  avoid: z.string(),
  updatedAt: z.iso.datetime(),
});

export type BodyKind = z.infer<typeof bodyKind>;
export type Article = z.infer<typeof article>;
export type FullArticle = z.infer<typeof fullArticle>;
export type NewArticle = z.infer<typeof newArticle>;
export type Section = z.infer<typeof section>;
export type CollectedArticle = z.infer<typeof collectedArticle>;
export type CollectStatus = z.infer<typeof collectStatus>;
export type NewProfile = z.infer<typeof newProfile>;
export type Profile = z.infer<typeof profile>;
