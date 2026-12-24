# 動かす場所

`server/` と `web/` は、自分がどこで動いているかを知らない。違うところは、動かす場所が渡す（[ADR-0002](../adr/0002-hosts-inject-what-differs.md)）。このリポジトリにあるのは、単体で動かす `standalone/` だけ。別の場所で動かすときも、`standalone/` を手本にして同じものを用意する。

## 渡すもの

| 渡すもの | 渡し方 | `standalone/` での例 |
|---|---|---|
| DB、天気の取り方、今の時刻 | `createRoomActions` に [`ServerHost`](../../server/src/actions/room-actions.ts) を渡す | [`main.ts`](../../standalone/server/main.ts) |
| アクションの呼び方 | `App` に渡す [`RoomHost`](../../web/src/host/room-host.tsx) の `actions` | [`http-actions.ts`](../../standalone/web/http-actions.ts) |
| 絵、名前、セリフ、地名 | 同じく `contents` | [`contents.ts`](../../standalone/web/contents.ts) |
| 色、書体、絵の描き方、画面の端の余白 | CSS の変数を `:root` で上書きする。変数は [`theme.css`](../../web/src/app/theme.css) にある | 上書きしていない |

足りないものがあると、型の検査で落ちる。

## 動かす場所がすること

- 立ち上げるときに、`server/migrations/` を DB に流す。
- 名前で呼ばれたアクションを `createRoomActions` の返したものへ渡し、結果を返す。要求と返事の形は、アクションの側で確かめるので、二重に確かめなくてよい。
- 画面は、TanStack Query の `QueryClientProvider` で包んだ中に `App` を置く。取ったデータの持ち方は、動かす場所のものを使う。
- 誰が使えるかを決める。`standalone/` は、立ち上げた端末からの接続だけを受ける。

## つながらないとき

天気の取り方が失敗しても、お部屋は開く。前に取った天気があれば、前のものだと分かるようにして出す。機能を足すときも、1つが止まってほかまで止まらないようにする。
