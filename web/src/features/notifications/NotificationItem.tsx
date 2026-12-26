import type { Notification } from "../../../../contract/notifications";
import { japanTime } from "../../components/japan-time";
import { LineIcon } from "../../components/LineIcon";

interface Props {
  notification: Notification;
  onRead: () => void;
  onDelete: () => void;
}

/** 通知1件。押すと読んだことになり、リンクがあれば別の画面で開く。 */
export function NotificationItem({ notification, onRead, onDelete }: Props) {
  const { title, url, readAt } = notification;
  const read = () => {
    if (readAt === null) onRead();
  };
  const className = "flex min-w-0 flex-1 items-start gap-3 py-3 text-left";
  return (
    <div className="flex items-start gap-1">
      {url === null ? (
        <button type="button" onClick={read} className={className}>
          <Contents notification={notification} />
        </button>
      ) : (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          onClick={read}
          className={className}
        >
          <Contents notification={notification} />
        </a>
      )}
      <button
        type="button"
        aria-label={`「${title}」を消す`}
        onClick={onDelete}
        className="text-ink-dim hover:text-ink -mr-3 min-h-11 shrink-0 px-3 text-sm transition-colors"
      >
        消す
      </button>
    </div>
  );
}

function Contents({ notification }: { notification: Notification }) {
  const { title, body, source, url, readAt, createdAt } = notification;
  const isUnread = readAt === null;
  const facts = [
    source,
    japanTime(new Date(createdAt)).dateTime,
    isUnread && "未読",
  ];
  return (
    <>
      <span
        className={`mt-2 size-2 shrink-0 rounded-full ${isUnread ? "bg-accent" : ""}`}
      />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className={`block ${isUnread ? "font-medium" : "text-ink-dim"}`}>
          {title}
          {url !== null && (
            <LineIcon
              path="M8 16 16 8M9 8h7v7"
              className="text-ink-dim ml-1 inline size-4"
            />
          )}
        </span>
        {body && (
          <span className="text-ink-dim mt-1 block text-sm whitespace-pre-wrap">
            {body}
          </span>
        )}
        <span className="text-ink-dim mt-1.5 block text-xs">
          {facts.filter(Boolean).join(" · ")}
        </span>
      </span>
    </>
  );
}
