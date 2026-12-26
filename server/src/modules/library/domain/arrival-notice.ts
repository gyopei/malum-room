import type { NewNotification } from "../../../../../contract/notifications";

/** 集めた記事が棚に並んだことの通知。 */
export function arrivalNotice(titles: string[]): NewNotification {
  return {
    title: `図書館に新しい記事が${titles.length}冊`,
    body: titles.join(" / "),
    source: "図書館",
    url: null,
  };
}
