import { describe, expect, test } from "bun:test";
import { ESLint } from "eslint";
import path from "node:path";
import tseslint from "typescript-eslint";

const REPO = path.resolve(import.meta.dir, "../..");
const eslint = new ESLint({
  cwd: REPO,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function rules(file: string, code: string) {
  const results = await eslint.lintText(`${code}\n`, {
    filePath: path.join(REPO, file),
  });
  return results
    .flatMap(({ messages }) => messages)
    .map(({ ruleId }) => ruleId);
}

describe("飛ばしたテスト", () => {
  test.each([
    ["server/test/a.test.ts", `test.skip("a", () => {});`],
    ["server/test/a.test.ts", `test.only("a", () => {});`],
    ["server/test/a.test.ts", `test.todo("a");`],
    ["server/test/a.test.ts", `test.if(false)("a", () => {});`],
    ["web/test/a.test.tsx", `describe.skip("a", () => {});`],
    ["e2e/a.e2e.ts", `test.fixme("a", () => {});`],
    ["e2e/a.e2e.ts", `test.describe.only("a", () => {});`],
  ])("%s の %s は落ちる", async (file, code) => {
    expect(await rules(file, code)).toContain("no-restricted-syntax");
  });

  test.each([
    ["server/test/a.test.ts", `test("a", () => {});`],
    ["server/test/a.test.ts", `test.each([1])("a", () => {});`],
    ["harness/a.ts", `rows.skip(1);`],
  ])("%s の %s は通る", async (file, code) => {
    expect(await rules(file, code)).not.toContain("no-restricted-syntax");
  });
});

describe("検査を止めるコメント", () => {
  const needsReason = "@eslint-community/eslint-comments/require-description";

  test.each([
    ["// eslint-disable-next-line no-debugger\ndebugger;", needsReason],
    ["/* eslint-disable */\ndebugger;", needsReason],
    [
      "// @ts-expect-error\nexport const a: string = 1;",
      "@typescript-eslint/ban-ts-comment",
    ],
  ])("理由がないと落ちる: %s", async (code, rule) => {
    expect(await rules("harness/a.ts", code)).toEqual([rule]);
  });

  test("理由があれば通る", async () => {
    const code =
      "// eslint-disable-next-line no-debugger -- 止めて調べる例\ndebugger;";
    expect(await rules("harness/a.ts", code)).toEqual([]);
  });

  test("何も止めていないなら、理由があっても落ちる", async () => {
    const code =
      "// eslint-disable-next-line no-debugger -- もう要らない\nexport const a = 1;";
    expect(await rules("harness/a.ts", code)).toEqual([null]);
  });
});
