import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sourceRoots } from "../direction.ts";
import { crowdedFolders } from "../folder-size.ts";
import { readPlaces } from "../structure.ts";

const REPO = path.resolve(import.meta.dir, "../..");
const tree = mkdtempSync(path.join(tmpdir(), "malum-room-"));
afterAll(() => rmSync(tree, { recursive: true }));

function fill(folder: string, count: number, extension: string) {
  mkdirSync(path.join(tree, folder), { recursive: true });
  for (let i = 0; i < count; i++) {
    writeFileSync(path.join(tree, folder, `${i}.${extension}`), "");
  }
}

test("コードのファイルを15個より多く直に置いたフォルダを、奥にあっても見つける", () => {
  fill("web/src/features/alpha", 8, "ts");
  fill("web/src/features/alpha", 8, "tsx");
  fill("web/src/features/beta", 15, "ts");
  fill("web/src/features/beta/inside", 15, "ts");
  fill("web/src/pictures", 16, "png");
  expect(crowdedFolders(tree, ["web/src"])).toEqual([
    "web/src/features/alpha（16個）",
  ]);
});

test("コードを直に置きすぎたフォルダは無い。落ちたら、docs/architecture/structure.md の「機能の分け方」を見て分ける", () => {
  expect(crowdedFolders(REPO, sourceRoots(readPlaces()))).toEqual([]);
});
