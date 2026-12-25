import type { Notification } from "../../../../contract/notifications";
import { Bubble } from "../../components/Bubble";

interface Props {
  notification: Notification;
  unreadCount: number;
  onOpen: () => void;
}

/** 読んでいない通知の題を出す吹き出し。押すと通知を開く。 */
export function NotificationBubble({
  notification,
  unreadCount,
  onOpen,
}: Props) {
  const { id, title } = notification;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`${title}（通知を開く。未読${unreadCount}件）`}
      onClick={onOpen}
      className="block cursor-pointer text-left"
    >
      <Bubble key={id} className="font-medium">
        <span className="bg-accent mr-2 inline-block size-2 rounded-full align-middle" />
        {title}
      </Bubble>
    </button>
  );
}
