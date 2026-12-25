import { useState } from "react";
import { ArticleView } from "../../features/library/ArticleView";
import { ProfileEditor } from "../../features/library/ProfileEditor";
import { Shelf } from "../../features/library/Shelf";
import { ScrollPage } from "./ScrollPage";

/** 図書館。棚から記事を選んで読む。どんな記事を集めるかも、ここで書く。 */
export function LibraryPage({ onLeave }: { onLeave: () => void }) {
  // 記事は番号で覚える
  const [opened, setOpened] = useState<"shelf" | "profile" | number>("shelf");
  const returnToShelf = () => {
    setOpened("shelf");
  };

  // key を分けると別の画面として作り直されるので、前の画面で送った位置が残らない
  if (opened === "shelf")
    return (
      <ScrollPage key="shelf" back="お部屋に戻る" onBack={onLeave}>
        <h1 className="sr-only">図書館</h1>
        <Shelf
          onOpenArticle={setOpened}
          onOpenProfile={() => {
            setOpened("profile");
          }}
        />
      </ScrollPage>
    );
  return (
    <ScrollPage key={opened} back="棚に戻る" onBack={returnToShelf}>
      {opened === "profile" ? (
        <ProfileEditor />
      ) : (
        <ArticleView id={opened} onDone={returnToShelf} />
      )}
    </ScrollPage>
  );
}
