import { InvalidRequest } from "../../../../../contract/actions";
import type { BodyKind } from "../../../../../contract/library";

const DIGEST_MIN = 600;
const GUIDE_MAX = 2000;

/** 本文に種類を付ける。詳しい訳は読みものになる長さ、案内は出典へ進みたくなる短さにする。本文が空なら null。 */
export function withKind(
  body: string | null,
  kind: BodyKind | null,
): { body: string; bodyKind: BodyKind } | null {
  if (!body) return null;

  const bodyKind = kind ?? (body.length >= DIGEST_MIN ? "digest" : "guide");
  const problem = lengthProblem(body, bodyKind);
  if (problem) throw new InvalidRequest(problem);
  return { body, bodyKind };
}

/** 本文の長さが種類に合わなければ、その理由を返す。 */
export function lengthProblem(body: string, kind: BodyKind): string | null {
  if (kind === "digest" && body.length < DIGEST_MIN) {
    return `digest の本文は、${DIGEST_MIN}字以上にする`;
  }
  if (kind === "guide" && body.length > GUIDE_MAX) {
    return `guide の本文は、${GUIDE_MAX}字までにする`;
  }
  return null;
}
