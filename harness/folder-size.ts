import { readdirSync } from "node:fs";
import path from "node:path";

const MOST = 15;

/** コードのファイルを、直に置きすぎているフォルダ。`roots` の下を、奥まで全部見る。 */
export function crowdedFolders(repo: string, roots: string[]): string[] {
  const sizes = new Map<string, number>();
  for (const root of roots) {
    const files = readdirSync(path.join(repo, root), {
      recursive: true,
      withFileTypes: true,
    }).filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name));
    for (const { parentPath } of files) {
      const folder = path.relative(repo, parentPath);
      sizes.set(folder, (sizes.get(folder) ?? 0) + 1);
    }
  }
  return [...sizes]
    .filter(([, size]) => size > MOST)
    .map(([folder, size]) => `${folder}（${size}個）`);
}
