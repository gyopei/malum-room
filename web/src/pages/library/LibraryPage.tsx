import { useState } from "react";
import { ArticleView } from "../../features/library/ArticleView";
import { FeedbackTally } from "../../features/library/FeedbackTally";
import { ProfileEditor } from "../../features/library/ProfileEditor";
import { Shelf } from "../../features/library/Shelf";
import { TalkButton } from "../../features/library/TalkButton";
import { useRefreshNotifications } from "../../features/notifications/use-notifications";
import { ScrollPage } from "./ScrollPage";

/** 図書館。棚から記事を選んで読む。どんな記事を集めるかも、ここで書く。どの画面からも、キャラクターに話しかけられる。 */
export function LibraryPage({ onLeave }: { onLeave: () => void }) {
  // 記事は番号で覚える
  const [opened, setOpened] = useState<"shelf" | "profile" | number>("shelf");
  // 読んでいない記事が無くなると、記事が並んだことの通知も、読んだことになる
  const refreshNotifications = useRefreshNotifications();
  const returnToShelf = () => {
    setOpened("shelf");
  };

  return (
    <>
      {/* key を分けると別の画面として作り直されるので、前の画面で送った位置が残らない */}
      {opened === "shelf" ? (
        <ScrollPage key="shelf" back="お部屋に戻る" onBack={onLeave}>
          <h1 className="sr-only">図書館</h1>
          <Shelf
            onOpenArticle={setOpened}
            onRead={refreshNotifications}
            onOpenProfile={() => {
              setOpened("profile");
            }}
          />
        </ScrollPage>
      ) : (
        <ScrollPage key={opened} back="棚に戻る" onBack={returnToShelf}>
          {opened === "profile" ? (
            <>
              <ProfileEditor />
              <FeedbackTally />
            </>
          ) : (
            <ArticleView id={opened} onDone={returnToShelf} />
          )}
        </ScrollPage>
      )}
      <TalkButton articleId={typeof opened === "number" ? opened : null} />
    </>
  );
}
