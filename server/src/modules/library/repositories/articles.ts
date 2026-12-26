import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  isNotNull,
  isNull,
} from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Article, FullArticle } from "../../../../../contract/library";
import type { Database } from "../../../db/database";

export const articles = sqliteTable("library_articles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  body: text("body"),
  bodyKind: text("body_kind", { enum: ["digest", "guide"] }),
  whyItMatters: text("why_it_matters").notNull(),
  category: text("category").notNull(),
  sourceName: text("source_name").notNull(),
  sourceUrl: text("source_url").notNull(),
  publishedAt: text("published_at"),
  origin: text("origin", { enum: ["collect", "manual"] }).notNull(),
  collectedAt: integer("collected_at", { mode: "timestamp_ms" }).notNull(),
  readAt: integer("read_at", { mode: "timestamp_ms" }),
});

type Row = typeof articles.$inferInsert;
type NewRow = Omit<Row, "id" | "readAt">;

export interface Articles {
  /** 読んでいないものが上で、どちらも新しく並んだ順。 */
  list(limit: number): Promise<Article[]>;
  find(id: number): Promise<FullArticle | null>;
  /** `since` から後に、集めて並べた記事の数。 */
  countCollected(since: Date): Promise<number>;
  add(row: NewRow): Promise<number>;
  /** 同じ出典の記事が無ければ並べる。並べたかどうかを返す。 */
  addIfNew(row: NewRow): Promise<boolean>;
  /** 同じ出典の記事を書き換えて、番号を返す。無ければ undefined。 */
  revise(sourceUrl: string, change: Partial<Row>): Promise<number | undefined>;
  hasUnread(): Promise<boolean>;
  setReadAt(id: number, readAt: Date | null): Promise<void>;
  remove(id: number): Promise<void>;
}

/** 棚の記事。1つの出典につき1件だけ持つ。 */
export function articlesIn(db: Database): Articles {
  // 本文は長いので、一覧では読まない
  const { body, ...listed } = getTableColumns(articles);
  return {
    async list(limit) {
      const rows = await db
        .select(listed)
        .from(articles)
        // 番号は、並んだ順に付く
        .orderBy(isNotNull(articles.readAt), desc(articles.id))
        .limit(limit);
      return rows.map(withWrittenTimes);
    },

    async find(id) {
      const [row] = await db
        .select({ ...listed, body })
        .from(articles)
        .where(eq(articles.id, id));
      return row ? withWrittenTimes(row) : null;
    },

    async countCollected(since) {
      const [found] = await db
        .select({ number: count() })
        .from(articles)
        .where(
          and(eq(articles.origin, "collect"), gte(articles.collectedAt, since)),
        );
      return found?.number ?? 0;
    },

    async add(row) {
      const [added] = await db
        .insert(articles)
        .values(row)
        .returning({ id: articles.id });
      if (!added) throw new Error("記事を並べられなかった");
      return added.id;
    },

    async addIfNew(row) {
      const added = await db
        .insert(articles)
        .values(row)
        .onConflictDoNothing({ target: articles.sourceUrl })
        .returning({ id: articles.id });
      return added.length > 0;
    },

    async revise(sourceUrl, change) {
      const [revised] = await db
        .update(articles)
        .set(change)
        .where(eq(articles.sourceUrl, sourceUrl))
        .returning({ id: articles.id });
      return revised?.id;
    },

    async hasUnread() {
      const found = await db
        .select({ id: articles.id })
        .from(articles)
        .where(isNull(articles.readAt))
        .limit(1);
      return found.length > 0;
    },

    async setReadAt(id, readAt) {
      await db.update(articles).set({ readAt }).where(eq(articles.id, id));
    },

    async remove(id) {
      await db.delete(articles).where(eq(articles.id, id));
    },
  };
}

function withWrittenTimes<
  Times extends { collectedAt: Date; readAt: Date | null },
>({ collectedAt, readAt, ...row }: Times) {
  return {
    ...row,
    collectedAt: collectedAt.toISOString(),
    readAt: readAt?.toISOString() ?? null,
  };
}
