import boundaries from "eslint-plugin-boundaries";
import { slotsOf, type Place } from "./structure.ts";

/** 置き場所の表が受け持つフォルダ。この下に、表に無い場所を作ると落ちる。 */
export function sourceRoots(places: Place[]): string[] {
  const roots = places.map(({ path }) => {
    const src = path.indexOf("/src/");
    return src === -1 ? path.split("/")[0] : path.slice(0, src + 4);
  });
  return [...new Set(roots)].filter((root) => root !== undefined);
}

/** 置き場所の表を、eslint-plugin-boundaries の設定にする。 */
export function directionRules(places: Place[]) {
  return {
    plugins: { boundaries },
    settings: {
      "import/resolver": { node: { extensions: [".ts", ".tsx"] } },
      "boundaries/elements": places.map(({ path }) => ({
        type: path,
        pattern: path.replaceAll(/<[^>]+>/g, "*"),
        capture: slotsOf(path),
        partialMatch: false,
      })),
    },
    rules: {
      "boundaries/no-unknown-files": "error",
      "boundaries/no-unknown-dependencies": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkAllOrigins: true,
          message:
            "{{ from.element.type }} から {{ dependency.source }} は呼べない。呼んでよい場所とパッケージは docs/architecture/structure.md の表にある",
          policies: places.flatMap(({ path: from, uses, packages }) => [
            ...[from, ...uses].map((to) =>
              allow(from, {
                element: { type: to, captured: sameNames(from, to) },
              }),
            ),
            ...packages.map((source) =>
              allow(from, {
                module: { origin: ["external", "core"], source },
              }),
            ),
          ]),
        },
      ],
    },
  } as const;
}

function allow(from: string, to: object) {
  return { from: { element: { type: from } }, allow: { to } };
}

/** `<機能>` のような同じ欄を両方が持つなら、入っている名前も同じときだけ呼べる。 */
function sameNames(from: string, to: string): Record<string, string> {
  const shared = slotsOf(to).filter((slot) => slotsOf(from).includes(slot));
  return Object.fromEntries(
    shared.map((slot) => [
      slot,
      `{{ lookup from.element.captured "${slot}" }}`,
    ]),
  );
}
