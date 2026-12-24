import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoomHost } from "../../host/room-host";

const queryKey = ["weather"];

export function useWeather() {
  const { actions } = useRoomHost();
  const { data, isPending } = useQuery({
    queryKey,
    queryFn: () => actions.getWeather({}),
  });
  return { weather: data?.weather ?? null, isPending };
}

export function useRefreshWeather() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => actions.refreshWeather({}),
    onSuccess: (answer) => queryClient.setQueryData(queryKey, answer),
  });
}
