# AGENTS.md

キャラクターが暮らす「お部屋」の Web アプリの、枠だけを置くリポジトリ（[README](README.md)）。住むキャラクターの中身と、使う人に関わる値は、ここには置かない。

作業者とは、いまエージェントに頼んでいる人のこと。

## 完了の条件

`just check` が通ること。通るまで「できた」と言わない。

## してはいけないこと

- 作業者の判断なしに、マージや公開をする
- [書かないもの](CONTRIBUTING.md#書かないもの) を、コード、文書、コミット、PR、課題に書く
- 検査を通すために、規則をゆるめたり、テストを消したりする。決まりのほうがおかしいと思ったら、理由をつけて作業者に提案する
- アクションの名前と、要求と返事の形を、作業者に聞かずに変える。画面の外からも名前で呼ばれている
- 形だけを変える PR に、動きを変える直しを混ぜる
- 作業者の指摘を、黙って見送る。同意できないときは、根拠を書いて返す

## コマンド

`just` から実行する。一覧は `just --list`。prettier、eslint、tsc を直接動かさない。足りないコマンドは justfile に足す。

はじめに [README の動かし方](README.md#動かし方) のとおりに道具と依存を入れ、`just install-browser` をする。試しに立ち上げるときは、`ROOM_DATA` に使い捨てのフォルダを渡す。手元の `data/` を汚さないため。

## 作業の流れ

1. 課題を1つ取り、そのキーを入れたブランチを作る（[課題とブランチ](CONTRIBUTING.md#課題とブランチ)）
2. 完了の条件を確かめるテストを先に書き、落ちることを見る。置く層は [テストと検査](docs/concepts/testing.md) で決める
3. 実装し、`just fmt` と `just check` を通す。変えたものは、実際に動かして見る
4. レビュー役（[reviewer](.claude/agents/reviewer.md)）に差分を見せ、指摘を直す。渡すのは課題の文と範囲だけにする。意図を説明すると、見方が甘くなるため
5. PR を出し、課題に書く。マージは作業者が決める

課題に無い作業を見つけたら、手を付けずに、課題の案として作業者に渡す。

## 読むもの

スキルは [`.claude/skills/`](.claude/skills/) にある。

| するとき | 読むもの |
|---|---|
| コードを足す、移す | [置き場所と、呼んでよい向き](docs/architecture/structure.md) |
| 動かす場所を足す、キャラクターを差し替える | [動かす場所](docs/architecture/hosts.md) |
| テストを足す、通らない検査を調べる | [テストと検査](docs/concepts/testing.md) |
| コードにコメントを書く | [コードのコメント](docs/concepts/code-comments.md) |
| 決まりを変える、決まりに無いことを決める | [原則](docs/principles.md) と [ADR](docs/adr/README.md) |
| 設計書を書く | [設計書の約束](docs/README.md) とスキル `technical-writing` |
| 作業者に返事を書く | スキル `reply` |
| 日本語の文を書く | スキル `writing-japanese` |
| PR を書く | スキル `pr-description` |
| するかどうかを聞かれた、案を見せられた | スキル `candid-judgment` |
| 何かを足す、作り直す | スキル `subtract-before-you-add` |
| 「できた」と言う | スキル `prove-it-works` |
