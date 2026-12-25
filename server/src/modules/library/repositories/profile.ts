import { eq } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { NewProfile, Profile } from "../../../../../contract/library";
import type { Database } from "../../../db/database";

const profiles = sqliteTable("library_profile", {
  id: integer("id").primaryKey(),
  interests: text("interests").notNull(),
  avoid: text("avoid").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export interface StoredProfile {
  read(): Promise<Profile | null>;
  save(given: NewProfile, updatedAt: Date): Promise<Profile>;
}

/** 関心プロファイル。1行だけ持ち、保存するたびに書き換える。 */
export function profileIn(db: Database): StoredProfile {
  const id = 1;
  return {
    async read() {
      const [row] = await db.select().from(profiles).where(eq(profiles.id, id));
      return row ? withWrittenTime(row) : null;
    },

    async save({ interests, avoid }, updatedAt) {
      const row = { interests, avoid, updatedAt };
      await db
        .insert(profiles)
        .values({ id, ...row })
        .onConflictDoUpdate({ target: profiles.id, set: row });
      return withWrittenTime(row);
    },
  };
}

function withWrittenTime({
  interests,
  avoid,
  updatedAt,
}: NewProfile & { updatedAt: Date }): Profile {
  return { interests, avoid, updatedAt: updatedAt.toISOString() };
}
