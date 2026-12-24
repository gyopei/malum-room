import { afterAll, describe, expect, test } from "bun:test";
import { ESLint } from "eslint";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import tseslint from "typescript-eslint";
import { readPlaces } from "../structure.ts";

const REPO = path.resolve(import.meta.dir, "../..");
const places = readPlaces();

// 表のどの場所にもファイルがある、見本のリポジトリ。`<機能>` などの欄には、alpha と beta の2つを作る
const tree = mkdtempSync(path.join(tmpdir(), "malum-room-"));
afterAll(() => rmSync(tree, { recursive: true }));

const folderOf = (place: string, name: string) =>
  place.replaceAll(/<[^>]+>/g, name);
for (const place of places) {
  for (const name of ["alpha", "beta"]) {
    const folder = path.join(tree, folderOf(place.path, name));
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, "there.ts"), "export {};\n");
  }
}

const eslint = new ESLint({
  cwd: tree,
  overrideConfigFile: path.join(REPO, "eslint.config.js"),
  overrideConfig: [
    tseslint.configs.disableTypeChecked,
    { settings: { "boundaries/root-path": tree } },
  ],
});

async function lint(file: string, code: string) {
  const results = await eslint.lintText(code, {
    filePath: path.join(tree, file),
  });
  return results.flatMap(({ messages }) => messages);
}

/** 落ちた規則の名前。 */
async function problems(file: string, code: string) {
  return (await lint(file, code)).map(({ ruleId }) => ruleId);
}

/** ある場所のファイルから、別の場所のファイルを読み込んだときに落ちる規則。 */
function importing(from: string, to: string) {
  const target = path.posix.relative(from, `${to}/there`);
  return problems(
    `${from}/here.ts`,
    `import "${target.startsWith(".") ? target : `./${target}`}";\n`,
  );
}

const blocked = ["boundaries/dependencies"];

describe("置き場所の表のとおりに呼べる", () => {
  test.each(places.map(({ path: from }) => from))("%s から", async (from) => {
    const allowed = new Set([
      from,
      ...(places.find((place) => place.path === from)?.uses ?? []),
    ]);

    for (const { path: to } of places) {
      const found = await importing(
        folderOf(from, "alpha"),
        folderOf(to, "alpha"),
      );
      expect({ to, found }).toEqual({
        to,
        found: allowed.has(to) ? [] : blocked,
      });
    }
  });
});

describe("守りたい向き", () => {
  test.each([
    [
      "画面は、サーバーの中を読めない",
      "web/src/features/alpha",
      "server/src/actions",
    ],
    [
      "決まりは、DBを読めない",
      "server/src/modules/alpha/domain",
      "server/src/modules/alpha/repositories",
    ],
    ["部品は、機能を読めない", "web/src/components", "web/src/features/alpha"],
    [
      "サーバーは、動かす場所を知らない",
      "server/src/actions",
      "standalone/server",
    ],
    ["画面は、動かす場所を知らない", "web/src/app", "standalone/web"],
    [
      "機能は、別の機能の中を読めない",
      "web/src/features/alpha",
      "web/src/features/beta",
    ],
    [
      "手順は、別の機能のDBを読めない",
      "server/src/modules/alpha/transaction-scripts",
      "server/src/modules/beta/repositories",
    ],
  ])("%s", async (_, from, to) => {
    expect(await importing(from, to)).toEqual(blocked);
  });

  test.each([
    [
      "型だけ読む",
      `import type { A } from "../../../../server/src/actions/there";\nexport type B = A;\n`,
    ],
    ["書き出し直す", `export * from "../../../../server/src/actions/there";\n`],
    [
      "後から読む",
      `export const later = () => import("../../../../server/src/actions/there");\n`,
    ],
  ])("%s書き方でも、画面はサーバーの中を読めない", async (_, code) => {
    expect(await problems("web/src/features/alpha/here.ts", code)).toEqual(
      blocked,
    );
  });

  test("直し方が分かる文を出す", async () => {
    const [found] = await lint(
      "web/src/components/here.ts",
      `import "../../../contract/there";\n`,
    );
    expect(found?.message).toBe(
      "web/src/components から ../../../contract/there は呼べない。呼んでよい場所とパッケージは docs/architecture/structure.md の表にある",
    );
  });
});

describe("外のパッケージ", () => {
  test.each([
    ["contract", "zod", true],
    ["contract", "node:fs", false],
    ["server/src/modules/alpha/domain", "zod", false],
    ["server/src/modules/alpha/repositories", "drizzle-orm/sqlite-core", true],
    ["server/src/modules/alpha/transaction-scripts", "drizzle-orm", false],
    ["server/src/actions", "some-host-sdk", false],
    ["web/src/components", "react", true],
    ["web/src/components", "bun", false],
    ["standalone/server", "node:fs/promises", true],
  ])("%s から %s", async (from, name, allowed) => {
    expect(await problems(`${from}/here.ts`, `import "${name}";\n`)).toEqual(
      allowed ? [] : blocked,
    );
  });
});

describe("置き場所", () => {
  test.each([
    "server/src/misc.ts",
    "server/src/modules/alpha/misc.ts",
    "server/src/modules/alpha/utils/misc.ts",
    "web/src/misc.tsx",
    "web/src/hooks/misc.ts",
    "standalone/misc.ts",
  ])("表に無い場所（%s）に置くと落ちる", async (file) => {
    expect(await problems(file, "export {};\n")).toEqual([
      "boundaries/no-unknown-files",
    ]);
  });

  test("無いファイルを読むと落ちる", async () => {
    expect(await problems("contract/here.ts", `import "./missing";\n`)).toEqual(
      ["boundaries/no-unknown-dependencies"],
    );
  });
});

describe("書いてはいけないところ", () => {
  const domainFile = "server/src/modules/alpha/domain/here.ts";

  test.each([
    ["Date.now()", "no-restricted-syntax"],
    ["new Date()", "no-restricted-syntax"],
    ["Date()", "no-restricted-syntax"],
    ["Math.random()", "no-restricted-syntax"],
    ["crypto.randomUUID()", "no-restricted-globals"],
    [`fetch("/")`, "no-restricted-globals"],
    ["process.env", "no-restricted-globals"],
  ])("決まりの中で %s を使うと落ちる", async (code, rule) => {
    expect(await problems(domainFile, `export const a = ${code};\n`)).toEqual([
      rule,
    ]);
  });

  test("渡された時刻の計算は、決まりの中でしてよい", async () => {
    const code =
      "export const hour = (now: Date) => new Date(now.getTime()).getUTCHours();\n";
    expect(await problems(domainFile, code)).toEqual([]);
  });

  test("画面から直に通信すると落ちる", async () => {
    const file = "web/src/features/alpha/here.ts";
    expect(await problems(file, `void fetch("/");\n`)).toEqual([
      "no-restricted-globals",
    ]);
  });
});
