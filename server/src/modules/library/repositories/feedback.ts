import { desc, eq, getTableColumns } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { FeedbackEntry } from "../../../../../contract/feedback";
import type { Database } from "../../../db/database";
import { articles } from "./articles";

const feedback = sqliteTable("library_feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  /** 図書館全体への反応なら null */
  articleId: integer("article_id"),
  rating: text("rating", { enum: ["interested", "not_interested"] }),
  comment: text("comment").notNull(),
  inputMethod: text("input_method", { enum: ["voice", "text"] }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

type NewRow = Omit<Required<typeof feedback.$inferInsert>, "id">;

export interface RecordedFeedback {
  /** 新しい順。 */
  list(): Promise<FeedbackEntry[]>;
  add(row: NewRow): Promise<void>;
  removeAbout(articleId: number): Promise<void>;
}

/** 記録した反応。 */
export function feedbackIn(db: Database): RecordedFeedback {
  return {
    async list() {
      const rows = await db
        .select({
          ...getTableColumns(feedback),
          articleTitle: articles.title,
          category: articles.category,
          sourceUrl: articles.sourceUrl,
        })
        .from(feedback)
        .leftJoin(articles, eq(feedback.articleId, articles.id))
        // 番号は、記録した順に付く
        .orderBy(desc(feedback.id));
      return rows.map((row) => ({
        ...row,
        articleTitle: row.articleTitle ?? "図書館全体への反応",
        category: row.category ?? "図書館全体",
        sourceUrl: row.sourceUrl ?? "",
        createdAt: row.createdAt.toISOString(),
      }));
    },

    async add(row) {
      await db.insert(feedback).values(row);
    },

    async removeAbout(articleId) {
      await db.delete(feedback).where(eq(feedback.articleId, articleId));
    },
  };
}
