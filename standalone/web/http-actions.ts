import {
  actions,
  type ActionContract,
  type RoomActions,
} from "../../contract/actions";

/** アクションを、standalone/server に HTTP で頼む。 */
export const httpActions: RoomActions = {
  getWeather: post("getWeather", actions.getWeather),
  refreshWeather: post("refreshWeather", actions.refreshWeather),
  getLibrary: post("getLibrary", actions.getLibrary),
  getArticle: post("getArticle", actions.getArticle),
  addArticle: post("addArticle", actions.addArticle),
  markRead: post("markRead", actions.markRead),
};

function post<Asked, Request, Response>(
  name: string,
  { response }: ActionContract<Asked, Request, Response>,
) {
  return async (request: Asked): Promise<Response> => {
    const answer = await fetch(`/actions/${name}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    return response.parse(await answer.json());
  };
}
