import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

/**
 * 動かす場所が渡す DB。SQLite で、表は server/migrations/ のとおりに作ってある。
 * DB の一部の操作しか見せない場所もあるので、求めるのは、お部屋が使うものだけにする。
 */
export type Database = Pick<
  BaseSQLiteDatabase<"async", unknown>,
  "delete" | "insert" | "select" | "update"
>;
