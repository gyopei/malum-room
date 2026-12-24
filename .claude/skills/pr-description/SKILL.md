---
name: pr-description
description: PR の題と本文の型。PR を作るときと、PR の本文を直すときに読む。
---

# PR の本文

- 題は、コミットのメッセージと同じ形（`type(scope): 要約`）で書く（[作業の約束](../../../CONTRIBUTING.md#コミットメッセージ)）。
- 課題はリポジトリの外にあり、読む人からは見えない。PR だけを読んで分かるように書く。
- 本文は40行までにし、[ひな形](../../../.github/pull_request_template.md) の順に書く。書くことのない見出しは立てない。
  1. 最初の行: `Refs: MALUM-8`
  2. `## なぜ`: 変える目的を1〜2行で書く
  3. `## 変更`: 何を変えたか。差分を読む前に、全体をつかめる粒度で書く
  4. `## 確かめたこと`: `just check` と、実際に動かして見たこと。確かめていないことは、そう書く
  5. `## レビューで見てほしいこと`: 人が判断すること。選んだ案と理由、手を付けなかったことも、ここに書く
- ログ、コミットの一覧、長い表は貼らない。
- 出したあとに、GitHub に載った本文を読み返す。末尾に AI との会話の URL が付いていたら消す。道具が自動で付けることがある。

## 出どころ

[pstack](https://github.com/cursor/plugins/tree/main/pstack) の poteto-mode/worker.md にある PR の本文の型。MIT License、Copyright (c) 2026 Lauren Tan。見出しは本PJの PR の形に合わせ、Scope、Tradeoffs、Blast Radius を落として「なぜ」を足した。
