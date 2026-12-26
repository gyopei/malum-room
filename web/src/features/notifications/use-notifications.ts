import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoomHost } from "../../host/room-host";

const queryKey = ["notifications"];

/** 届いた通知を、新しい順に受け取る。読んでいないものは、分けても返す。 */
export function useNotifications() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getNotifications({}),
    // 図書館にいる間に届くことがあるので、お部屋に戻るたびに読み直す
    staleTime: 0,
    select: ({ notifications }) => ({
      all: notifications,
      unread: notifications.filter(({ readAt }) => readAt === null),
    }),
  });
}

export function useMarkNotificationRead() {
  return useChange(useRoomHost().actions.markNotificationRead);
}

export function useMarkAllNotificationsRead() {
  return useChange(useRoomHost().actions.markAllNotificationsRead);
}

export function useDeleteNotification() {
  return useChange(useRoomHost().actions.deleteNotification);
}

/** 通知を読み直す関数を受け取る。お部屋にいない間も読み直すので、戻ったときに古い通知を出さない。 */
export function useRefreshNotifications(): () => void {
  const queryClient = useQueryClient();
  return () => void queryClient.refetchQueries({ queryKey });
}

/** 通知を変えて、読み直す。読み直すまでは、終わったことにしない。 */
function useChange<Request>(change: (request: Request) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}
