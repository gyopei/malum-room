import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { ActionResponse } from "../../../../contract/actions";
import { useRoomHost } from "../../host/room-host";
import { refreshFeedback } from "./use-feedback";

type Library = ActionResponse<"getLibrary">;

const queryKey = ["library"];

/** 集めている間、棚を読み直す間隔。 */
const COLLECTING_INTERVAL = 15_000;

/** 棚の記事を、読んでいないものと読んだものに分けて受け取る。看板の数も、ここから数える。関心プロファイルと、記事を集める仕事の様子も付いてくる。 */
export function useShelf() {
  const { actions } = useRoomHost();
  return useQuery({
    queryKey,
    queryFn: () => actions.getLibrary({}),
    // 集まった記事は、画面の外から棚に並ぶ
    refetchInterval: ({ state }) =>
      state.data?.status.running ? COLLECTING_INTERVAL : false,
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

/** 棚を読み直す。棚を閉じていても読み直すので、戻ったときには、もう新しくなっている。 */
export function refreshShelf(queryClient: QueryClient): Promise<void> {
  return queryClient.refetchQueries({ queryKey, exact: true });
}

/** 読んだかどうかを変える。`onChanged` は、画面を移った後でも呼ばれる。 */
export function useMarkRead(onChanged?: () => void) {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.markRead,
    onSuccess: () => {
      onChanged?.();
      return refreshShelf(queryClient);
    },
  });
}

/** 記事を棚から外す。手元の棚からも外すので、読み直しを待たずに棚へ戻れる。 */
export function useRemoveArticle() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.deleteArticle,
    onSuccess: async (_, { id }) => {
      await changeShelf(queryClient, ({ articles }) => ({
        articles: articles.filter((article) => article.id !== id),
      }));
      void refreshFeedback(queryClient);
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
    onSuccess: ({ profile }) => changeShelf(queryClient, () => ({ profile })),
  });
}

/** 記事を集め始める。始まったら、集め終わるまで、棚はときどき読み直される。 */
export function useCollectNews() {
  const { actions } = useRoomHost();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: actions.collectNews,
    onSuccess: ({ status }) => changeShelf(queryClient, () => ({ status })),
  });
}

/** 手元の棚を書き換える。読み直しの途中なら止めて、後から届く古い棚で上書きされないようにする。 */
async function changeShelf(
  queryClient: QueryClient,
  change: (shelf: Library) => Partial<Library>,
): Promise<void> {
  await queryClient.cancelQueries({ queryKey, exact: true });
  queryClient.setQueryData<Library>(
    queryKey,
    (shelf) => shelf && { ...shelf, ...change(shelf) },
  );
}
