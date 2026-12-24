import { test as base } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const repository = path.resolve(import.meta.dirname, "..");

/** 空のデータから、本物の入口で立ち上げたお部屋。 */
class Room {
  url = "";
  private readonly data: string;
  private server: ChildProcess | undefined;

  constructor(data: string) {
    this.data = data;
  }

  async start() {
    const server = spawn("bun", ["standalone/server/main.ts"], {
      cwd: repository,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: "0",
        ROOM_DATA: this.data,
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    this.server = server;
    this.url = await new Promise<string>((resolve, reject) => {
      server.stdout.on("data", (chunk) => {
        const [url] = /http:\S+/.exec(String(chunk)) ?? [];
        if (url) resolve(url);
      });
      server.once("exit", () => {
        reject(new Error("お部屋が立ち上がらなかった"));
      });
    });
  }

  async stop() {
    if (this.server?.exitCode !== null) return;
    const exited = once(this.server, "exit");
    this.server.kill();
    await exited;
  }
}

export const test = base.extend<{ room: Room }>({
  room: async ({}, use) => {
    const data = await mkdtemp(path.join(tmpdir(), "room-"));
    const room = new Room(data);
    await room.start();
    await use(room);
    await room.stop();
    await rm(data, { recursive: true });
  },
});

export { expect } from "@playwright/test";
