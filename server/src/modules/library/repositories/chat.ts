import { desc, eq, isNull } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { ChatMessage } from "../../../../../contract/chat";
import type { Database } from "../../../db/database";

const messages = sqliteTable("library_chat_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  /** 図書館全体の話なら null */
  articleId: integer("article_id"),
  role: text("role", { enum: ["user", "character"] }).notNull(),
  text: text("text").notNull(),
  recorded: integer("recorded", { mode: "boolean" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** 1つの会話で、さかのぼれる発言の数。 */
const LIST_MAX = 200;

/** 1回のやりとり。 */
interface Exchange {
  articleId: number | null;
  /** 言ったこと */
  message: string;
  reply: string;
  /** 言ったことを、感想として記録したか */
  recorded: boolean;
  createdAt: Date;
}

export interface Chat {
  /** 古い順。長くなった会話は、新しいほうから200件まで。 */
  list(articleId: number | null): Promise<ChatMessage[]>;
  add(exchange: Exchange): Promise<{ sent: ChatMessage; reply: ChatMessage }>;
  removeAbout(articleId: number): Promise<void>;
}

/** キャラクターとの会話。記事ごとと、図書館全体で分けて持つ。 */
export function chatIn(db: Database): Chat {
  return {
    async list(articleId) {
      const rows = await db
        .select()
        .from(messages)
        .where(
          articleId === null
            ? isNull(messages.articleId)
            : eq(messages.articleId, articleId),
        )
        .orderBy(desc(messages.id))
        .limit(LIST_MAX);
      return rows.map(asMessage).reverse();
    },

    async add({ articleId, message, reply, recorded, createdAt }) {
      const common = { articleId, createdAt };
      const rows = await db
        .insert(messages)
        .values([
          { ...common, role: "user", text: message, recorded: false },
          { ...common, role: "character", text: reply, recorded },
        ])
        .returning();
      const saved = (role: ChatMessage["role"]) => {
        const row = rows.find((row) => row.role === role);
        if (!row) throw new Error("会話を残せなかった");
        return asMessage(row);
      };
      return { sent: saved("user"), reply: saved("character") };
    },

    async removeAbout(articleId) {
      await db.delete(messages).where(eq(messages.articleId, articleId));
    },
  };
}

function asMessage({
  id,
  role,
  text,
  recorded,
  createdAt,
}: typeof messages.$inferSelect): ChatMessage {
  return { id, role, text, recorded, createdAt: createdAt.toISOString() };
}
