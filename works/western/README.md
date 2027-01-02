# 大通りの早抜き

西部の大通りでガンマンと荒くれ者がにらみ合う。目と腰元を切り返し、早抜きから閃光までを同じ画で見せる。ガンマンの肩越しに、荒くれ者が一拍立ち続け、膝をついて肩から倒れるところを映す。そのあと、ガンマンはシングルアクションアーミーの舞台小道具を素早く二回転させ、手から放ってホルスターに収める。

```sh
bun scripts/film/mix.ts works/western
bun run film page works/western/main.json
bun run film contact works/western/main.json --at 2.20,2.30,2.57,3.13,3.34,3.65,4.23,4.37,4.50,4.63,4.80,4.97,5.07,5.15,5.63
```

[study.json](study.json) の `cues` で、動きの開始秒と終了秒を指定する。

| 動作 | 値 |
| --- | --- |
| 腰元へ手を寄せる | `ready` |
| 素早く抜く | `reveal` |
| 閃光を出す秒と、その後に小道具を下ろす区間 | `duel.flash` と `duel.lower` |
| 荒くれ者の膝が抜け始める秒 | `duel.fall`（省略時は閃光と同時） |
| 手元で回す区間と回転数 | `flourish` と `turns`（省略可） |
| ホルスターに戻す区間と、投げ入れるときに手を離す秒 | `stow` と `toss`（`toss` は省略可） |
| 収納後に手を戻す区間 | `release` |

`roles` は配役、`at` は大通りでの立ち位置、`cuts` はカット開始秒と構図。閃光と膝・肩が接地する時刻から、[sound.json](sound.json) が効果音を合わせる。

他の作品で使うときは [main.json](main.json) と同じように [western](../../film/western/index.ts) を読み込み、作品の配役、秒とカットを渡す。
