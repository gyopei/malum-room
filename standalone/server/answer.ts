import { isActionName } from "../../contract/actions";
import {
  type createRoomActions,
  InvalidRequest,
} from "../../server/src/actions/room-actions";

/** 名前で頼まれたアクションを動かし、結果を JSON で返す。 */
export async function answer(
  actions: ReturnType<typeof createRoomActions>,
  name: string,
  request: Request,
): Promise<Response> {
  // ほかのサイトのページは、許しなしに JSON を送れない。それ以外の形を断ると、勝手に呼ばれずに済む
  if (request.headers.get("content-type") !== "application/json") {
    return problem(415, "content-type は application/json にする");
  }
  if (!isActionName(name)) return problem(404, `${name} は無い`);

  try {
    return Response.json(await actions[name](await request.json()));
  } catch (error) {
    if (error instanceof InvalidRequest || error instanceof SyntaxError) {
      return problem(400, error.message);
    }
    console.error(`${name} が失敗した`, error);
    return problem(500, "サーバーで失敗した");
  }
}

function problem(status: number, message: string): Response {
  return Response.json({ message }, { status });
}
