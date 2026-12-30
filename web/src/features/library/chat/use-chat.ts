import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActionResponse } from "../../../../../contract/actions";
import type { InputMethod } from "../../../../../contract/chat";
import { useRoomHost } from "../../../host/room-host";
import { refreshFeedback } from "../use-feedback";
import { refreshShelf } from "../use-library";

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
    mutationFn: (spoken: { message: string; inputMethod: InputMethod }) =>
      actions.sendChatMessage({ articleId, ...spoken }),
    onSuccess: async ({ sent, reply }) => {
      const queryKey = keyOf(articleId);
      // 読み直しの途中なら止めて、後から届く古い会話で上書きされないようにする
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<ActionResponse<"getChat">>(
        queryKey,
        (chat) => chat && { messages: [...chat.messages, sent, reply] },
      );
      // 返事はもう出せるので、読み直しは待たない
      if (reply.recorded) {
        void refreshShelf(queryClient);
        void refreshFeedback(queryClient);
      }
    },
  });
}
