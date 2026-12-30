# ADR（Architecture Decision Records）

決めたことを、1件1ファイルで残す。

- ADR は、決めたときの記録。今の決まりの正本ではない。今の決まりは、設計書、検査、[作業の約束](../../CONTRIBUTING.md) に書く。
- 残すのは、作りや、大事にすることに関わる判断だけ。小さな判断は書かない。
- 見出しは、背景、決定、検討した案、見直すきっかけ、影響。「影響」には、決めたことが書かれている場所へのリンクを置く。
- 決めたことを変えるときは、新しい ADR を書く。古いほうは、状態を `Superseded by ADR-XXXX` に変えるだけで、本文は書き換えない。今の決まりを書いた設計書は、同じ PR で直す。

状態は、`Accepted`（採用）と `Superseded by ADR-XXXX`（置き換え済み）の2つ。採用するかどうかは、その ADR を足す PR をマージするかどうかで決める。

## 索引

| ADR | 決めたこと | 状態 |
|---|---|---|
| [0001](0001-publish-only-the-frame.md) | 部屋の枠だけを公開し、住むキャラクターの中身は別のリポジトリに置く | Accepted |
| [0002](0002-hosts-inject-what-differs.md) | 動かす場所ごとに違うものは、動かす場所が渡す | Accepted |
| [0003](0003-contract-in-zod.md) | 画面とサーバーの約束は、zod の契約として先に書く | Accepted |
| [0004](0004-check-reads-the-structure-table.md) | 置き場所の決まりは設計書の表に書き、検査がそれを読む | Accepted |
| [0005](0005-features-then-roles.md) | 機能ごとに分け、サーバーの中は手順、決まり、DBの読み書きに分ける | Accepted |
| [0006](0006-just-check-is-done.md) | 完了の条件は `just check` 1つにする | Accepted |
| [0007](0007-one-package-on-bun.md) | 1つのパッケージにして bun で動かし、道具の版を固定する | Accepted |
| [0008](0008-documents-by-concern.md) | 設計書は関心事ごとに分け、AI エージェントの入口は1つにする | Accepted |
| [0009](0009-no-external-resources.md) | ブラウザに、外のサーバーから読み込ませない | Accepted |
| [0010](0010-split-a-large-feature-inside.md) | 大きくなった機能は、機能の中でフォルダに分ける | Accepted |
