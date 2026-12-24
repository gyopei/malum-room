# malum-room

キャラクターが暮らす「お部屋」の Web アプリです。開くと部屋にキャラクターがいて、時計や天気が見えます。

このリポジトリにあるのは、部屋の枠だけです。誰が住むか、どこで動かすかは外から渡すので、枠のコードを変えずに差し替えられます。

> 作りはじめたところです。いまあるのは設計書と検査までで、部屋はまだ動きません。

## 見どころ

- **枠と中身を分ける**: キャラクターの絵やセリフ、動かす場所の都合は、枠のコードに入りません（[ADR-0001](docs/adr/0001-publish-only-the-frame.md)、[ADR-0002](docs/adr/0002-hosts-inject-what-differs.md)）。
- **設計書の表が、そのまま検査になる**: 何をどこに置き、どこから何を呼んでよいかは [1つの表](docs/architecture/structure.md) にあります。検査はその表を読むので、設計書とコードが食い違うと落ちます（[ADR-0004](docs/adr/0004-check-reads-the-structure-table.md)）。
- **完了の条件が1つ**: 人が直しても AI エージェントが直しても、`just check` が通れば終わりです（[ADR-0006](docs/adr/0006-just-check-is-done.md)）。

## 構成

| 場所 | 中身 |
|---|---|
| [`docs/`](docs/README.md) | 設計書と、決めた理由（ADR）。最初に読むのは [概要](docs/overview.md) |
| [`harness/`](harness/) | 検査のうち、自分たちで書いたもの |
| [`justfile`](justfile) | コマンドの入口 |
| [`AGENTS.md`](AGENTS.md) | AI エージェントの入口 |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | 作業の約束 |

## 準備と検査

道具の版は `mise.toml` に書いてあり、[mise](https://mise.jdx.dev/) がまとめて入れます。

```sh
mise trust      # このリポジトリの mise.toml を信頼する（初回だけ）
mise install    # bun、Node.js、just と、検査の道具を入れる
just install    # npm の依存を入れる
just check      # 全部の検査とテスト
```
