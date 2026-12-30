import { expect, test } from "bun:test";
import { joinHeard } from "../src/features/library/chat/use-voice";

test.each([
  ["区切って届いた発言は、つなげる", ["空の話を", "増やして"]],
  [
    "伸びながら何度も届いた発言は、重ねない",
    ["空", "空の話を", "空の話を増やして"],
  ],
  [
    "伸びながら届いた後に、次の発言が続いてもよい",
    ["空の", "空の話を", "増や", "増やして"],
  ],
  [
    "同じものがもう一度届いても、重ねない",
    ["空の話を増やして", "空の話を増やして"],
  ],
  ["空の結果が挟まってもよい", ["空の話を", "", "増やして"]],
])("%s", (_, results) => {
  expect(joinHeard(results)).toBe("空の話を増やして");
});

test("何も聞き取っていなければ、空", () => {
  expect(joinHeard([])).toBe("");
});
