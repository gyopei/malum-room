import { describe, expect, test } from "bun:test";
import { readPlaces, slotsOf } from "../structure.ts";

const table = (...rows: string[]) =>
  [
    "# 置き場所",
    "",
    "| 場所 | 置くもの | 呼んでよい場所 | 使ってよいパッケージ |",
    "|---|---|---|---|",
    ...rows,
    "",
    "| 資材 | 置き場所 |",
    "|---|---|",
    "| `theme.css` | 色 |",
  ].join("\n");

describe("置き場所の表", () => {
  test("場所ごとに、呼んでよい場所とパッケージを読む", () => {
    const places = readPlaces(
      table(
        "| `contract` | 約束 | なし | `zod` |",
        "| `web/src/pages/<画面>` | 画面 | `contract` | `react` `react-dom` |",
      ),
    );
    expect(places).toEqual([
      { path: "contract", uses: [], packages: ["zod"] },
      {
        path: "web/src/pages/<画面>",
        uses: ["contract"],
        packages: ["react", "react-dom"],
      },
    ]);
  });

  test.each([
    ["表が無い", "# 置き場所\n", "見出しの行が無い"],
    ["行が無い", table(), "見出しの行が無い"],
    ["欄が足りない", table("| `contract` | 約束 | なし |"), "| `contract` |"],
    [
      "呼んでよい場所が、表に無い",
      table("| `web/src/app` | 画面 | `contracts` | なし |"),
      "web/src/app が呼ぶ contracts",
    ],
  ])("%sなら、何も検査しないまま通さずに止まる", (_, markdown, reason) => {
    expect(() => readPlaces(markdown)).toThrow(reason);
  });

  test("名前の入る欄を取り出す", () => {
    expect(slotsOf("server/src/modules/<機能>/domain")).toEqual(["機能"]);
    expect(slotsOf("contract")).toEqual([]);
  });
});
