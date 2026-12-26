import { useRoomHost } from "../../host/room-host";
import { QuietButton } from "../../components/QuietButton";
import { NotificationItem } from "./NotificationItem";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "./use-notifications";

/** 届いた通知の一覧。 */
export function NotificationPanel() {
  const words = useRoomHost().contents.words.notifications;
  const { all = [], unread = [] } = useNotifications().data ?? {};
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const remove = useDeleteNotification();

  if (all.length === 0) {
    return (
      <div className="py-4 text-center">
        <p className="font-display text-lg">{words.empty}</p>
        <p className="text-ink-dim mt-2 text-sm">{words.emptyGuide}</p>
      </div>
    );
  }
  return (
    <>
      {unread.length > 0 && (
        <div className="mb-2 flex items-center justify-between">
          <p className="text-ink-dim text-sm">未読 {unread.length}件</p>
          <QuietButton
            disabled={markAllRead.isPending}
            onClick={() => {
              markAllRead.mutate({});
            }}
          >
            全部既読にする
          </QuietButton>
        </div>
      )}
      {(markRead.isError || markAllRead.isError) && (
        <Failure message={words.markReadFailed} />
      )}
      {remove.isError && <Failure message={words.deleteFailed} />}
      <ul className="divide-line divide-y">
        {all.map((notification) => (
          <li key={notification.id}>
            <NotificationItem
              notification={notification}
              onRead={() => {
                markRead.mutate({ id: notification.id });
              }}
              onDelete={() => {
                remove.mutate({ id: notification.id });
              }}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

function Failure({ message }: { message: string }) {
  return (
    <p role="alert" className="text-danger my-2 text-sm">
      {message}
    </p>
  );
}
