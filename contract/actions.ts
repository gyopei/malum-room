import { z } from "zod";
import { weather } from "./weather";

/** アクションの名前と、要求と返事の形。画面の外からも、この名前で呼ばれる。 */
export const actions = {
  /** 天気を返す。1時間以内に取ったものがあれば、取り直さない。1度も取れていなければ null。 */
  getWeather: {
    request: z.object({}),
    response: z.object({ weather: weather.nullable() }),
  },
  /** 天気を取り直して返す。取れなければ、前に取ったものを返す。 */
  refreshWeather: {
    request: z.object({}),
    response: z.object({ weather: weather.nullable() }),
  },
};

/** アクション1つ分の約束。 */
export interface ActionContract<Request, Response> {
  request: z.ZodType<Request>;
  response: z.ZodType<Response>;
}

type Actions = typeof actions;

export type ActionName = keyof Actions;
export type ActionRequest<Name extends ActionName> = z.infer<
  Actions[Name]["request"]
>;
export type ActionResponse<Name extends ActionName> = z.infer<
  Actions[Name]["response"]
>;

/** アクションを関数として並べたもの。サーバーが作り、画面が受け取る。 */
export type RoomActions = {
  [Name in ActionName]: (
    request: ActionRequest<Name>,
  ) => Promise<ActionResponse<Name>>;
};

export function isActionName(name: string): name is ActionName {
  return Object.hasOwn(actions, name);
}
