import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActionResponse } from "../../../../contract/actions";
import { useRoomHost } from "../../host/room-host";

const keyOf = (articleId: number | null) => ["library", "chat", articleId];

/** キャラクターとの会話。`articleId` が null なら、図書館全体についての会話。 */
export function useChat(articleId: number | null) {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey: keyOf(articleId),
    queryFn: () => actions.getChat({ articleId }),
  });
}

/** 話しかける。返事が届いたら、手元の会話に、言ったことと一緒に足す。 */
export function useSendMessage(articleId: number | null) {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message: string) =>
      actions.sendChatMessage({ articleId, message }),
    onSuccess: async ({ sent, reply }) => {
      const queryKey = keyOf(articleId);
      // 読み直しの途中なら止めて、後から届く古い会話で上書きされないようにする
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<ActionResponse<"getChat">>(
        queryKey,
        (chat) => chat && { messages: [...chat.messages, sent, reply] },
      );
    },
  });
}
