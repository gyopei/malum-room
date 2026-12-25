/** 本文の書き方（contract の FullArticle）を、見出し、箇条書き、段落、強調にする。ほかの書き方は、文字のまま出す。 */
export function ArticleText({ text }: { text: string }) {
  return toBlocks(text).map(({ kind, lines }, index) => {
    switch (kind) {
      case "heading":
        return (
          <h3 key={index} className="mt-9 text-lg leading-snug font-bold">
            {withStrong(lines.join("").slice(3))}
          </h3>
        );
      case "list":
        return (
          <ul
            key={index}
            className="mt-4 list-disc space-y-2 pl-5 leading-loose"
          >
            {lines.map((line, at) => (
              <li key={at}>{withStrong(line.slice(2))}</li>
            ))}
          </ul>
        );
      case "paragraph":
        return (
          <p key={index} className="mt-4 leading-loose whitespace-pre-wrap">
            {withStrong(lines.join("\n"))}
          </p>
        );
    }
  });
}

interface Block {
  kind: "heading" | "list" | "paragraph";
  lines: string[];
}

/** 空行と、行の種類が変わるところで分ける。見出しの前後に空行が無い本文も届くため。見出しは、いつも1行。 */
function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let isAfterBlank = false;
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      isAfterBlank = true;
      continue;
    }
    const kind = kindOf(line);
    const last = isAfterBlank ? undefined : blocks.at(-1);
    isAfterBlank = false;
    if (last?.kind === kind && kind !== "heading") last.lines.push(line);
    else blocks.push({ kind, lines: [line] });
  }
  return blocks;
}

function kindOf(line: string): Block["kind"] {
  if (line.startsWith("## ")) return "heading";
  return line.startsWith("- ") ? "list" : "paragraph";
}

function withStrong(text: string) {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, index) =>
      index % 2 === 1 ? <strong key={index}>{part}</strong> : part,
    );
}
