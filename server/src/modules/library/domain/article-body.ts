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
  if (bodyKind === "digest" && body.length < DIGEST_MIN) {
    throw new InvalidRequest(`digest の本文は、${DIGEST_MIN}字以上にする`);
  }
  if (bodyKind === "guide" && body.length > GUIDE_MAX) {
    throw new InvalidRequest(`guide の本文は、${GUIDE_MAX}字までにする`);
  }
  return { body, bodyKind };
}
