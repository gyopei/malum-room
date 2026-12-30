import { actions, type ActionContract } from "../../contract/actions";
import type { ScreenActions } from "../../web/src/host/room-host";

/** アクションを、standalone/server に HTTP で頼む。 */
export const httpActions: ScreenActions = {
  getWeather: post("getWeather", actions.getWeather),
  refreshWeather: post("refreshWeather", actions.refreshWeather),
  getNotifications: post("getNotifications", actions.getNotifications),
  markNotificationRead: post(
    "markNotificationRead",
    actions.markNotificationRead,
  ),
  markAllNotificationsRead: post(
    "markAllNotificationsRead",
    actions.markAllNotificationsRead,
  ),
  deleteNotification: post("deleteNotification", actions.deleteNotification),
  getLibrary: post("getLibrary", actions.getLibrary),
  getArticle: post("getArticle", actions.getArticle),
  markRead: post("markRead", actions.markRead),
  deleteArticle: post("deleteArticle", actions.deleteArticle),
  saveProfile: post("saveProfile", actions.saveProfile),
  collectNews: post("collectNews", actions.collectNews),
  getChat: post("getChat", actions.getChat),
  sendChatMessage: post("sendChatMessage", actions.sendChatMessage),
  getFeedback: post("getFeedback", actions.getFeedback),
  getShowings: post("getShowings", actions.getShowings),
  collectShowings: post("collectShowings", actions.collectShowings),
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
