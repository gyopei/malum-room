import { and, desc, eq, isNull } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
  NewNotification,
  Notification,
} from "../../../../../contract/notifications";
import type { Database } from "../../../db/database";

const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  body: text("body"),
  source: text("source"),
  url: text("url"),
  readAt: integer("read_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** 1度に見られる通知の数。 */
const LIST_MAX = 50;

export interface Notifications {
  /** 新しい順に、50件まで。 */
  list(): Promise<Notification[]>;
  add(notification: NewNotification, createdAt: Date): Promise<number>;
  markRead(id: number, readAt: Date): Promise<void>;
  /** 読んでいないものだけを、読んだことにする。 */
  markAllRead(readAt: Date): Promise<void>;
  /** そこから届いたもののうち、読んでいないものを、読んだことにする。 */
  markReadFrom(source: string, readAt: Date): Promise<void>;
  remove(id: number): Promise<void>;
}

/** 届いた通知。 */
export function notificationsIn(db: Database): Notifications {
  return {
    async list() {
      const rows = await db
        .select()
        .from(notifications)
        // 番号は、届いた順に付く
        .orderBy(desc(notifications.id))
        .limit(LIST_MAX);
      return rows.map((row) => ({
        ...row,
        readAt: row.readAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      }));
    },

    async add(notification, createdAt) {
      const [row] = await db
        .insert(notifications)
        .values({ ...notification, createdAt })
        .returning();
      if (!row) throw new Error("通知を残せなかった");
      return row.id;
    },

    async markRead(id, readAt) {
      await db
        .update(notifications)
        .set({ readAt })
        .where(eq(notifications.id, id));
    },

    async markAllRead(readAt) {
      await db
        .update(notifications)
        .set({ readAt })
        .where(isNull(notifications.readAt));
    },

    async markReadFrom(source, readAt) {
      await db
        .update(notifications)
        .set({ readAt })
        .where(
          and(eq(notifications.source, source), isNull(notifications.readAt)),
        );
    },

    async remove(id) {
      await db.delete(notifications).where(eq(notifications.id, id));
    },
  };
}
