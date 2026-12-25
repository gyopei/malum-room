/** 本文の書き方（contract の FullArticle）を、見出し、箇条書き、段落、強調にする。ほかの書き方は、文字のまま出す。 */
export function ArticleText({ text }: { text: string }) {
  return text.split(/\n\s*\n/).map((block, index) => {
    if (block.startsWith("## ")) {
      return (
        <h3 key={index} className="mt-9 text-lg leading-snug font-bold">
          {withStrong(block.slice(3))}
        </h3>
      );
    }
    const lines = block.split("\n");
    if (lines.every((line) => line.startsWith("- "))) {
      return (
        <ul key={index} className="mt-4 list-disc space-y-2 pl-5 leading-loose">
          {lines.map((line, at) => (
            <li key={at}>{withStrong(line.slice(2))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={index} className="mt-4 leading-loose whitespace-pre-wrap">
        {withStrong(block)}
      </p>
    );
  });
}

function withStrong(text: string) {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, index) =>
      index % 2 === 1 ? <strong key={index}>{part}</strong> : part,
    );
}
