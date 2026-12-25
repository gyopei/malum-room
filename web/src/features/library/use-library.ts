import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { ActionResponse } from "../../../../contract/actions";
import { useRoomHost } from "../../host/room-host";

type Library = ActionResponse<"getLibrary">;

const queryKey = ["library"];

/** 棚の記事を、読んでいないものと読んだものに分けて受け取る。看板の数も、ここから数える。関心プロファイルも付いてくる。 */
export function useShelf() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getLibrary({}),
    select: ({ articles, ...rest }) => ({
      ...rest,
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
        .getQueryData<Library>(queryKey)
        ?.articles.find((article) => article.id === id);
      return article && { article: { ...article, body: null } };
    },
    // 本文が無いので、新しいものとは扱わず、すぐに取りにいく
    initialDataUpdatedAt: 0,
  });
}

/** 読んだかどうかを変える。棚を閉じていても読み直すので、戻ったときには、もう新しくなっている。 */
export function useMarkRead() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.markRead,
    onSuccess: () => queryClient.refetchQueries({ queryKey, exact: true }),
  });
}

/** 記事を棚から外す。手元の棚からも外すので、読み直しを待たずに棚へ戻れる。 */
export function useRemoveArticle() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.deleteArticle,
    onSuccess: (_, { id }) => {
      changeShelf(queryClient, ({ articles }) => ({
        articles: articles.filter((article) => article.id !== id),
      }));
      return queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });
}

/** 関心プロファイルを保存する。保存したものは返事で分かるので、棚は読み直さない。 */
export function useSaveProfile() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.saveProfile,
    onSuccess: ({ profile }) => {
      changeShelf(queryClient, () => ({ profile }));
    },
  });
}

/** 手元の棚を書き換える。 */
function changeShelf(
  queryClient: QueryClient,
  change: (shelf: Library) => Partial<Library>,
): void {
  queryClient.setQueryData<Library>(
    queryKey,
    (shelf) => shelf && { ...shelf, ...change(shelf) },
  );
}
