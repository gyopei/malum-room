import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActionResponse } from "../../../../contract/actions";
import { useRoomHost } from "../../host/room-host";

const queryKey = ["library"];

/** 棚の記事を、読んでいないものと読んだものに分けて受け取る。看板の数も、ここから数える。 */
export function useShelf() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getLibrary({}),
    select: ({ articles }) => ({
      unread: articles.filter(({ readAt }) => readAt === null),
      read: articles.filter(({ readAt }) => readAt !== null),
    }),
  });
}

/** 開いた記事。棚にある題と要約を先に返し、本文は届いたら足す。本文が届かなくても、題と要約は残る。 */
export function useArticle(id: number) {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: [...queryKey, id],
    queryFn: () => actions.getArticle({ id }),
    initialData: () => {
      const article = queryClient
        .getQueryData<ActionResponse<"getLibrary">>(queryKey)
        ?.articles.find((article) => article.id === id);
      return article && { article: { ...article, body: null } };
    },
    // 本文が無いので、新しいものとは扱わず、すぐに取りにいく
    initialDataUpdatedAt: 0,
  });
}

export function useMarkRead() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => actions.markRead({ id, read: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}
