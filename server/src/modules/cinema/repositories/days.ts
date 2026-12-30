import { gte, lt } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import type { Showing } from "../../../../../contract/cinema";
import type { Database } from "../../../db/database";

// 1日分を1行に入れるので、入れ替えの途中で、前の分と混ざることがない
const days = sqliteTable(
  "cinema_days",
  {
    theatreId: integer("theatre_id").notNull(),
    date: text("date").notNull(),
    isAnnounced: integer("is_announced", { mode: "boolean" }).notNull(),
    showings: text("showings", { mode: "json" })
      .$type<(Showing & { isStageGreeting: boolean })[]>()
      .notNull(),
    /** 最後に読み取れた時刻。集めるように頼んだだけで、1度も読み取れていなければ null */
    collectedAt: integer("collected_at", { mode: "timestamp_ms" }),
    /** いちばん新しい収集で、読み取れなかったか */
    isUnreadable: integer("is_unreadable", { mode: "boolean" }).notNull(),
  },
  ({ theatreId, date }) => [primaryKey({ columns: [theatreId, date] })],
);

export type StoredDay = typeof days.$inferSelect;

export interface Days {
  /** `since` からの、全部の館の分。 */
  list(since: string): Promise<StoredDay[]>;
  /** 1館の1日分を、まるごと入れ替える。 */
  replace(
    day: Omit<StoredDay, "collectedAt" | "isUnreadable"> & {
      collectedAt: Date;
    },
  ): Promise<void>;
  /** 集めるように頼んだことを残す。前の分があれば、そのままにする。 */
  markAsked(theatreId: number, date: string): Promise<void>;
  /** 読み取れなかったことだけを残す。前の分は、そのままにする。 */
  markUnreadable(theatreId: number, date: string): Promise<void>;
  removeBefore(date: string): Promise<void>;
}

/** 館ごと、日ごとの上映。 */
export function daysIn(db: Database): Days {
  const target = [days.theatreId, days.date];
  const unread = { isAnnounced: false, showings: [], collectedAt: null };
  return {
    async list(since) {
      return db.select().from(days).where(gte(days.date, since));
    },

    async replace(day) {
      const row = { ...day, isUnreadable: false };
      await db
        .insert(days)
        .values(row)
        .onConflictDoUpdate({ target, set: row });
    },

    async markAsked(theatreId, date) {
      await db
        .insert(days)
        .values({ theatreId, date, ...unread, isUnreadable: false })
        .onConflictDoNothing();
    },

    async markUnreadable(theatreId, date) {
      await db
        .insert(days)
        .values({ theatreId, date, ...unread, isUnreadable: true })
        .onConflictDoUpdate({ target, set: { isUnreadable: true } });
    },

    async removeBefore(date) {
      await db.delete(days).where(lt(days.date, date));
    },
  };
}
