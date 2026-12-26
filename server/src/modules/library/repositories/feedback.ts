import { eq } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Database } from "../../../db/database";

const feedback = sqliteTable("library_feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  /** 図書館全体への感想なら null */
  articleId: integer("article_id"),
  rating: text("rating", { enum: ["interested", "not_interested"] }),
  comment: text("comment").notNull(),
  inputMethod: text("input_method", { enum: ["voice", "text"] }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

type NewRow = Omit<Required<typeof feedback.$inferInsert>, "id">;

export interface RecordedFeedback {
  add(row: NewRow): Promise<void>;
  removeAbout(articleId: number): Promise<void>;
}

/** 記録した感想。 */
export function feedbackIn(db: Database): RecordedFeedback {
  return {
    async add(row) {
      await db.insert(feedback).values(row);
    },

    async removeAbout(articleId) {
      await db.delete(feedback).where(eq(feedback.articleId, articleId));
    },
  };
}
