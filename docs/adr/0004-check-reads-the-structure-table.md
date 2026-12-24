# ADR-0004 置き場所の決まりは設計書の表に書き、検査がそれを読む

- 状態: Accepted
- 日付: 2026-12-24

## 背景

置き場所と呼ぶ向きの決まりは、設計書、lint の設定、それを確かめるテストの3か所に書くことになりやすい。別々に書くと、決まりを変えるたびに3か所を直す。直し忘れると、設計書と検査が食い違う。

## 決定

- 決まりは [置き場所と、呼んでよい向き](../architecture/structure.md) の表にだけ書く。
- 検査には、できあいの [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries) を使う。設定は、表から作る。
- 表のとおりに落ちることは、`harness/test/` のテストで確かめる。

## 検討した案

- **lint の設定に直接書き、設計書には図だけを置く**: 図が古くなっても気づけない。
- **向きだけを見る別の道具（dependency-cruiser）を使う**: 例外の書き方と動かし方が、2通りになる。
- **規則を自分で書く**: できあいの規則で足りた。自分で書くと、直し続けるコードが増える。

## 見直すきっかけ

- 表に書けない決まりが要るようになった。
- 規則が、狙いと違うところで止めることが2回起きた。

## 影響

- [harness/structure.ts](../../harness/structure.ts)、[harness/direction.ts](../../harness/direction.ts)、[eslint.config.js](../../eslint.config.js)。
