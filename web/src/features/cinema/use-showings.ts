import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoomHost } from "../../host/room-host";

const queryKey = ["cinema"];

/** 集めている間、上映を読み直す間隔。 */
const COLLECTING_INTERVAL = 15_000;

/** この週末の上映。映画館と、上映を集める仕事の様子も付いてくる。 */
export function useShowings() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getShowings({}),
    // 集まった上映は、画面の外から並ぶ
    refetchInterval: ({ state }) =>
      state.data?.theatres.some(({ status }) => status.running)
        ? COLLECTING_INTERVAL
        : false,
  });
}

/** 上映を集め始める。始まったら、集め終わるまで、上映はときどき読み直される。 */
export function useCollectShowings() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.collectShowings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}
