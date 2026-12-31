import { createClient } from "@libsql/client";
import { serve } from "bun";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createRoomActions } from "../../server/src/actions/room-actions";
import page from "../web/index.html";
import { answer } from "./answer";
import { fillShelf } from "./sample-articles";
import { sampleCollector } from "./sample-collector";
import { sampleReply } from "./sample-reply";
import { openTheatre, sampleShowingsCollector } from "./sample-showings";
import { sampleWeather } from "./sample-weather";

const repository = path.resolve(import.meta.dir, "../..");
const folder = process.env["ROOM_DATA"] ?? path.join(repository, "data");
const port = Number(process.env["PORT"] ?? 3000);
// 週末や夜の画面を試すときに、今の時刻の代わりを渡せる
const pretended = process.env["ROOM_NOW"];
const now = () => (pretended ? new Date(pretended) : new Date());

await mkdir(folder, { recursive: true });
const db = drizzle(
  createClient({ url: `file:${path.join(folder, "room.db")}` }),
);
await migrate(db, {
  migrationsFolder: path.join(repository, "server/migrations"),
});
const actions: ReturnType<typeof createRoomActions> = createRoomActions({
  db,
  now,
  fetchWeather: sampleWeather(now),
  collector: sampleCollector(
    (articles) => actions.saveCollectedArticles({ articles }),
    now,
  ),
  writeReply: sampleReply,
  showingsCollector: sampleShowingsCollector(
    (showings) => actions.saveShowings(showings),
    now,
  ),
});
await fillShelf(actions);
await openTheatre(actions);

const server = serve({
  // 使うのはこの端末だけ。ほかの端末からはつながらない
  hostname: "127.0.0.1",
  port,
  routes: {
    "/": page,
    "/widget": page,
    "/actions/:name": {
      POST: (request) => answer(actions, request.params.name, request),
    },
  },
  fetch: () => new Response("Not Found", { status: 404 }),
});

console.log(`部屋を開いた: ${server.url.href}`);
