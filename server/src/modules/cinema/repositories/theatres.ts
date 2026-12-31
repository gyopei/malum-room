import { asc, notInArray } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { NewTheatre, Theatre } from "../../../../../contract/cinema";
import type { Database } from "../../../db/database";

const theatres = sqliteTable("cinema_theatres", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  position: integer("position").notNull(),
});

export interface Theatres {
  /** 渡された順。 */
  list(): Promise<Theatre[]>;
  /** 渡した館だけにする。同じ名前の館は、番号を変えない。消した館の番号は使い回さないので、残った上映が、ほかの館に付くことはない。 */
  replace(given: NewTheatre[]): Promise<void>;
}

/** お気に入りの映画館。 */
export function theatresIn(db: Database): Theatres {
  return {
    list() {
      const { id, name, url } = theatres;
      return db
        .select({ id, name, url })
        .from(theatres)
        .orderBy(asc(theatres.position));
    },

    async replace(given) {
      const names = given.map(({ name }) => name);
      await db.delete(theatres).where(notInArray(theatres.name, names));
      for (const [position, { name, url }] of given.entries()) {
        await db
          .insert(theatres)
          .values({ name, url, position })
          .onConflictDoUpdate({
            target: theatres.name,
            set: { url, position },
          });
      }
    },
  };
}
