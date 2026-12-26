import { expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRoomActions } from "../src/actions/room-actions";
import { hostWith, openDatabase } from "./room";

test("表がもうある DB に重ねても、中身を残したまま立ち上がる", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "room-"));
  const url = `file:${path.join(folder, "room.db")}`;
  const now = () => new Date("2026-12-24T21:00:00+09:00");

  const before = await openDatabase(url);
  await createRoomActions(hostWith({ db: before, now })).addNotification({
    title: "前からある通知",
  });
  // SQL を流した記録が無い DB は、ほかの作り方で同じ表を持っている DB と同じに見える
  await before.run(sql`DROP TABLE __drizzle_migrations`);

  const db = await openDatabase(url);
  const { notifications } = await createRoomActions(
    hostWith({ db, now }),
  ).getNotifications({});
  expect(notifications).toMatchObject([{ title: "前からある通知" }]);
  await rm(folder, { recursive: true });
});
