import { z } from "zod";
import { collectStatus } from "./library";
import { webUrl } from "./web-url";

/** 「2027-01-08」のような、日本時間の日付。 */
const date = z.iso.date();

/** 「18:10」のような、日本時間の時刻。夜中の0時を過ぎると、その日の続きとして「24:30」のように数える。 */
const time = z.string().regex(/^\d\d:[0-5]\d$/);

/** 公式のページに書いてある時刻。「9:05」とも、夜中を「0:30」とも「24:30」とも書ける。 */
const listedTime = z.string().regex(/^[0-2]?\d:[0-5]\d$/);

/** お気に入りの映画館。 */
export const newTheatre = z.object({
  name: z.string().trim().min(1).max(50),
  /** 上映の予定が載っている、公式のページ */
  url: webUrl,
});
export const theatre = newTheatre.extend({ id: z.number() });

/** 上映1回。 */
export const showing = z.object({
  /** 作品名。どの館のものも同じ書き方にそろえ、上映形態や宣伝の文は除く */
  title: z.string(),
  startsAt: time,
  /** 書いてなければ null */
  endsAt: time.nullable(),
  /** 字幕、吹替、IMAX など、同じ作品でも回によって違うこと */
  formats: z.array(z.string()),
  /** この回か、この作品の、公式のページ */
  url: webUrl,
});

/** 集めてきた上映1回。舞台挨拶の回も、数えるために受け取る。 */
export const collectedShowing = showing.extend({
  title: z.string().trim().min(1).max(200),
  /** 公式のページに書いてあったままの作品名。舞台挨拶の回かどうかを見分けるのにも使う */
  listedTitle: z.string().trim().min(1).max(300),
  startsAt: listedTime,
  endsAt: listedTime.nullable().default(null),
  formats: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  /** 舞台挨拶の付く回。よその館からの中継も入れる */
  isStageGreeting: z.boolean().default(false),
  /** 無いか、http でなければ、館のページを代わりに使う。1件のために、その日の全部が並ばなくなるのを防ぐ */
  url: z.string().max(2000).nullable().default(null),
});

/** 集めてきた、1館の1日分。読み取れなかった日は、入れない。 */
export const collectedDay = z.object({
  date,
  /** その日の予定が、もう発表されているか */
  isAnnounced: z.boolean(),
  showings: z.array(collectedShowing).max(300),
});

/** 1館の1日分の、最後に読み取れたときの様子。showing は上映がある、none は上映が無い、unannounced はまだ発表が無い、uncollected は1度も読み取れていない。 */
export const dayState = z.enum([
  "showing",
  "none",
  "unannounced",
  "uncollected",
]);

/** 1日分の上映。どの館のものも、始まる時刻の順に並べる。 */
export const showingDay = z.object({
  date,
  showings: z.array(showing.extend({ theatreId: z.number() })),
  /** 並べなかった、舞台挨拶の回の数 */
  stageGreetings: z.number(),
  theatres: z.array(
    z.object({
      theatreId: z.number(),
      state: dayState,
      /** いちばん新しい収集で、読み取れなかったか。前に読み取れていれば、その分が並んでいる */
      isUnreadable: z.boolean(),
      /** 並んでいる分を集めた時刻。1度も集めていなければ null */
      collectedAt: z.iso.datetime().nullable(),
    }),
  ),
});

/** 映画館と、その館の上映を集める仕事の様子。 */
export const theatreWithStatus = theatre.extend({ status: collectStatus });

export type NewTheatre = z.infer<typeof newTheatre>;
export type Theatre = z.infer<typeof theatre>;
export type Showing = z.infer<typeof showing>;
export type CollectedShowing = z.infer<typeof collectedShowing>;
export type CollectedDay = z.infer<typeof collectedDay>;
export type DayState = z.infer<typeof dayState>;
export type ShowingDay = z.infer<typeof showingDay>;
