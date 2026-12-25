import { useState } from "react";
import { ArticleView } from "../../features/library/ArticleView";
import { Shelf } from "../../features/library/Shelf";
import { ScrollPage } from "./ScrollPage";

/** 図書館。棚から記事を選んで読む。 */
export function LibraryPage({ onLeave }: { onLeave: () => void }) {
  const [openedId, setOpenedId] = useState<number | null>(null);
  const returnToShelf = () => {
    setOpenedId(null);
  };

  // key を分けると別の画面として作り直されるので、前の画面で送った位置が残らない
  return openedId === null ? (
    <ScrollPage key="shelf" back="お部屋に戻る" onBack={onLeave}>
      <h1 className="sr-only">図書館</h1>
      <Shelf onOpen={setOpenedId} />
    </ScrollPage>
  ) : (
    <ScrollPage key="article" back="棚に戻る" onBack={returnToShelf}>
      <ArticleView id={openedId} onDone={returnToShelf} />
    </ScrollPage>
  );
}
