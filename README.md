# malum-room

キャラクターが暮らす部屋の Web アプリです。開くと、そこにキャラクターがいます。天気や図書館など、部屋で使う機能を1つずつ足していけます。

このリポジトリにあるのは、部屋の枠だけです。誰が住むか、どこで動かすかは外から渡すので、枠のコードを変えずに差し替えられます。見本のキャラクターとデータを置いてあるので、単体でも動きます。

<img src="docs/images/room.webp" width="830" alt="左は、夜の部屋に見本のキャラクターがいて、時計、天気、図書館と映画館への看板、届いた通知が出ている画面。中央は、図書館の棚に記事が並んでいる画面。右は、記事についてキャラクターと話している画面" />

## 見どころ

- **枠と中身を分ける**: キャラクターの絵やセリフ、動かす場所の都合は、枠のコードに入りません（[ADR-0001](docs/adr/0001-publish-only-the-frame.md)、[ADR-0002](docs/adr/0002-hosts-inject-what-differs.md)）。
- **設計書の表が、そのまま検査になる**: 何をどこに置き、どこから何を呼んでよいかは [1つの表](docs/architecture/structure.md) にあります。検査はその表を読むので、設計書とコードが食い違うと落ちます（[ADR-0004](docs/adr/0004-check-reads-the-structure-table.md)）。
- **完了の条件が1つ**: 人が直しても AI エージェントが直しても、`just check` が通れば終わりです（[ADR-0006](docs/adr/0006-just-check-is-done.md)）。

## 動かし方

道具の版は `mise.toml` に書いてあり、[mise](https://mise.jdx.dev/) がまとめて入れます。

```sh
mise trust      # このリポジトリの mise.toml を信頼する（初回だけ）
mise install    # bun、Node.js、just と、検査の道具を入れる
just install    # npm の依存を入れる
just start      # 部屋を立ち上げる。http://127.0.0.1:3000 を開く
```

データは `data/` に残ります。ポートと、データの置き場所は、`PORT` と `ROOM_DATA` で変えられます。`ROOM_NOW` に `2027-01-08T18:00:00+09:00` のような時刻を渡すと、サーバーの時計がそこで止まります。週末の上映など、日によって変わる画面を試すときに使います。

住むキャラクターを替えるには、[`standalone/web/contents.ts`](standalone/web/contents.ts) を書き換えます。別の場所で動かすときに要るものは [動かす場所](docs/architecture/hosts.md) にあります。

## 直すとき

```sh
just dev               # コードを直すたびに、画面へ反映しながら動かす
just install-browser   # 画面のテストで使う Chromium を入れる（初回だけ）
just check             # 全部の検査とテスト
```

| 場所 | 中身 |
|---|---|
| [`contract/`](contract/) | 画面とサーバーの約束 |
| [`server/`](server/) | アクションを受けて処理し、DB に残す |
| [`web/`](web/) | 画面 |
| [`standalone/`](standalone/) | 単体で動かす入口と、見本のキャラクターとデータ |
| [`e2e/`](e2e/) | 画面のテスト |
| [`harness/`](harness/) | 検査のうち、自分たちで書いたもの |
| [`docs/`](docs/README.md) | 設計書と、決めた理由（ADR）。最初に読むのは [概要](docs/overview.md) |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | 作業の約束 |
| [`AGENTS.md`](AGENTS.md) | AI エージェントの入口 |

ハーネスと設計書の作りは、先に作った [harness-sample](https://github.com/gyopei/harness-sample) を下敷きにしています。

## ライセンス

[MIT License](LICENSE) です。スキルに取り込んだ文の許諾は [THIRD_PARTY_NOTICES.md](.claude/skills/THIRD_PARTY_NOTICES.md) にあります。
