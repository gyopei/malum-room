import { readFileSync } from "node:fs";

const DOCUMENT = "docs/architecture/structure.md";
const HEADER = "| 場所 | 置くもの | 呼んでよい場所 | 使ってよいパッケージ |";

/** 置き場所の表の1行。場所は `<機能>` のような、名前の入る欄を含むことがある。 */
export interface Place {
  path: string;
  uses: string[];
  packages: string[];
}

/** 設計書の置き場所の表を読む。検査はこの表のとおりに動くので、表を直せば検査も変わる。 */
export function readPlaces(markdown = readDocument()): Place[] {
  const [, afterHeader = ""] = markdown.split(HEADER);
  const [table = ""] = afterHeader.split("\n\n");
  const rows = table.split("\n").slice(2);
  if (rows.length === 0) throw unreadable(`見出しの行が無い（${HEADER}）`);

  const places = rows.map((row) => {
    const cells = row.split("|").slice(1, -1).map(namesIn);
    const [path, , uses, packages] = cells;
    if (cells.length !== 4 || !path?.[0] || !uses || !packages) {
      throw unreadable(row);
    }
    return { path: path[0], uses, packages };
  });

  const known = new Set(places.map(({ path }) => path));
  for (const { path, uses } of places) {
    const unknown = uses.filter((used) => !known.has(used));
    if (unknown.length > 0) {
      throw unreadable(
        `${path} が呼ぶ ${unknown.join("、")} が、「場所」の列に無い`,
      );
    }
  }
  return places;
}

/** 場所の中の、`<機能>` のように名前の入る欄。 */
export function slotsOf(path: string): string[] {
  return [...path.matchAll(/<([^>]+)>/g)].map(([, slot = ""]) => slot);
}

function readDocument(): string {
  return readFileSync(new URL(`../${DOCUMENT}`, import.meta.url), "utf8");
}

function namesIn(cell: string): string[] {
  return [...cell.matchAll(/`([^`]+)`/g)].map(([, name = ""]) => name);
}

function unreadable(reason: string): Error {
  return new Error(`${DOCUMENT} の表を読めない: ${reason}`);
}
