import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useRoomHost } from "../../host/room-host";

const queryKey = ["library", "feedback"];

/** 記録した反応の数と、新しいものから20件。 */
export function useFeedback() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getFeedback({ limit: 20 }),
  });
}

/** 反応が増えるか消えた後に読み直す。集計を閉じていても読み直すので、次に開いたときには、もう新しくなっている。 */
export function refreshFeedback(queryClient: QueryClient): Promise<void> {
  return queryClient.refetchQueries({ queryKey });
}
