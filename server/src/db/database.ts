import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

/** 動かす場所が渡す DB。SQLite で、表は server/migrations/ のとおりに作ってある。 */
export type Database = BaseSQLiteDatabase<"async", unknown>;
