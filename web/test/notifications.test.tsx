import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Notification } from "../../contract/notifications";
import { NotificationItem } from "../src/features/notifications/NotificationItem";

function markup(change: Partial<Notification>): string {
  const notification: Notification = {
    id: 1,
    title: "灯台の見学会",
    body: null,
    source: null,
    url: null,
    readAt: null,
    createdAt: "2026-12-24T12:05:00.000Z",
    ...change,
  };
  const ignore = () => {};
  return renderToStaticMarkup(
    <NotificationItem
      notification={notification}
      onRead={ignore}
      onDelete={ignore}
    />,
  );
}

/** タグを除いた文字。 */
const text = (change: Partial<Notification>) =>
  markup(change)
    .replaceAll(/<[^>]*>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();

test("通知には、題と、日本時間での届いた時刻が出る。本文と、どこからかは、あれば出る", () => {
  expect(text({})).toBe("灯台の見学会 12/24 21:05 · 未読 消す");
  expect(text({ body: "来月の1日から", source: "見本新聞" })).toBe(
    "灯台の見学会 来月の1日から 見本新聞 · 12/24 21:05 · 未読 消す",
  );
});

test("読んだ通知には、未読と出ない", () => {
  expect(text({ readAt: "2026-12-24T12:06:00.000Z" })).toBe(
    "灯台の見学会 12/24 21:05 消す",
  );
});

test("リンクのある通知だけが、別の画面で開くリンクになる", () => {
  expect(markup({ url: "https://example.com/tour" })).toContain(
    '<a href="https://example.com/tour" target="_blank"',
  );
  expect(markup({})).not.toContain("<a ");
});
