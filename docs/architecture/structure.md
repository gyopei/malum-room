# 置き場所と、呼んでよい向き

何をどこに置き、どこから何を呼んでよいか。`just check` は、下の表をそのまま読んで検査する。決まりを変えるときは、表を直せば検査も変わる（[ADR-0004](../adr/0004-check-reads-the-structure-table.md)）。

```mermaid
flowchart LR
  subgraph standalone["動かす場所（standalone）"]
    hostWeb["画面の入口"]
    hostServer["サーバーの入口"]
  end
  subgraph web["web"]
    app --> pages --> features --> components
  end
  subgraph server["server"]
    actions --> scripts["transaction-scripts"] --> repositories --> db
    scripts --> domain
  end
  hostWeb --> app
  hostServer --> actions
  features --> contract
  actions --> contract
```

矢印は「使う側 → 使われる側」。主なものだけを描いた。全部は次の表にある。

## 置き場所

| 場所 | 置くもの | 呼んでよい場所 | 使ってよいパッケージ |
|---|---|---|---|
| `contract` | 画面とサーバーの約束。アクションの名前と、要求と返事の形 | なし | `zod` |
| `server/src/actions` | アクションの入口。要求と返事を契約で確かめ、操作の手順を呼ぶ | `contract` `server/src/modules/<機能>/transaction-scripts` `server/src/modules/<機能>/domain` `server/src/modules/<機能>/repositories` `server/src/db` | なし |
| `server/src/modules/<機能>/transaction-scripts` | 操作の手順。1つの操作を1つの関数で書く | `contract` `server/src/modules/<機能>/domain` `server/src/modules/<機能>/repositories` | なし |
| `server/src/modules/<機能>/domain` | 決まり。渡された値だけで答えが決まる関数と、外から取ってくるものの型 | `contract` | なし |
| `server/src/modules/<機能>/repositories` | DBの読み書きと、その表の定義 | `contract` `server/src/db` | `drizzle-orm` |
| `server/src/db` | DBの接続の型 | なし | `drizzle-orm` |
| `web/src/app` | 組み立て。受け取ったものを配り、どの画面を出すかを決める | `web/src/pages/<画面>` `web/src/host` | `react` |
| `web/src/pages/<画面>` | 部屋や図書館のような場所1つ分の画面 | `web/src/features/<機能>` `web/src/components` `web/src/host` | `react` |
| `web/src/features/<機能>` | サーバーから取ったデータと、それを使う部品 | `contract` `web/src/components` `web/src/host` | `react` `@tanstack/react-query` |
| `web/src/components` | どの機能でも使う、表示の部品と書式（日付の書き方など） | なし | `react` |
| `web/src/host` | 動かす場所から受け取るものの型と、受け取り口 | `contract` | `react` |
| `standalone/server` | 単体で動かすときの、サーバーの入口と見本 | `contract` `server/src/actions` `standalone/web` | `@libsql/client` `drizzle-orm` `bun` `node:*` |
| `standalone/web` | 単体で動かすときの、画面の入口と見本 | `contract` `web/src/app` `web/src/host` | `react` `react-dom` `@tanstack/react-query` |

- `<機能>` と `<画面>` には名前が入る。同じ欄を持つ場所どうしは、名前も同じときだけ呼べる。たとえば `weather` の手順から、ほかの機能のDBは読み書きできない。
- 同じ場所の中では、自由に呼んでよい。
- `server/src/`、`web/src/`、`contract/`、`standalone/` の下で、表に無い場所にファイルを作ると落ちる。テストは `server/test/` と `web/test/` に置く。
- パッケージを足すときは、使う場所の行に書く。どこが何に頼っているかを、この表だけで見られるようにするため。

## 機能の分け方

一緒に変わるものは、同じ機能に置く。サーバーと画面で、同じ機能には同じ名前を付ける。

上の表の場所では、1つのフォルダに直に置くコードのファイルを15個までにする。超えると検査で落ちる。画面の機能が超えたら、機能は分けずに、一緒に変わるものごとのフォルダをその中に作る。2つ以上のフォルダで使うものと、どのフォルダにも入らないものは、機能の直下に置く（`library` の `use-library.ts` など。[ADR-0010](../adr/0010-split-a-large-feature-inside.md)）。

機能どうしの呼び出しは、いまは1組も許していない。ある機能で起きたことを別の機能に伝えるときは、呼ぶ側が関数を引数で受け取り、`server/src/actions` でつなぐ（記事が並ぶと通知が届く、など）。直接呼ぶことが要るようになったら、どちらがどちらを使うかを決め、表と ADR を直す。2つの機能が同じ表示の部品を使うなら、`web/src/components` に移す。

## サーバー

- 決まり（`domain`）は、今の時刻、乱数、DB、通信に触れない。必要な値は引数で受け取る。`Date.now()` や `fetch` などを書くと検査で落ちる。
- DBの表は、持ち主の機能の `repositories` だけが定義し、読み書きする。
- アクションの入口には、決まりを書かない。決まりは `domain` に、順番は `transaction-scripts` に書く。

## 画面

- 通信は、`web/src/host` で受け取った口を通す。`fetch` などを直接使うと検査で落ちる。通信のしかたは、動かす場所ごとに違うため。
- 届いた値を見せるための計算（感想の件数のまとめなど）は、それを使う部品と同じ場所に置く。保存する値や、次の動きを左右する決まりは、サーバーの `domain` に置く。
- `components` は、データの取り方を知らない。値と、押されたときにすることを、引数で受け取る。

## 資材

| 資材 | 置き場所 |
|---|---|
| 色、書体の指定、動き | `web/src/app/theme.css` |
| アイコン | 使う機能のフォルダ。2つ以上の機能で使うものは `web/src/components` |
| キャラクターと部屋の絵、名前、セリフ、使う人に話しかける文、地名 | このコードには置かない。[動かす場所](hosts.md) が渡す。見本は `standalone/web` |
| DBの変更（SQL） | `server/migrations/`。表は `IF NOT EXISTS` を付けて作り、もうある DB にも重ねられるようにする |

## 機能を足すとき

1. `contract/` に、アクションの名前と、要求と返事の形を書く
2. `server/src/modules/<機能>/` を作り、`server/src/actions` に並べる
3. `web/src/features/<機能>/` を作り、使う画面に置く
4. 外から取ってくるものがあれば `domain` に、使う人に話しかける文があれば `web/src/host` に型を書き、`standalone` に見本を置く
