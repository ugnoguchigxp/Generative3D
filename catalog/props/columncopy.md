# 石柱の王名の輪を手で写した紙（CLEOPATRA の書きこみ）

黄みがかった紙に、絵の文字を囲んだ縦長の輪が二つ描かれ、片方の横に赤い字で CLEOPATRA と書いてある。
縦46 cm・横34 cmで、地面や机に平らに寝かせる。19世紀にバンクスが写した石柱の文字をもとにした、図のための作り物。

- 使える所: JSON の台本
- 別名: 写し、書き写し、メモ、王名の輪、カルトゥーシュ、ヒエログリフ、象形文字、クレオパトラ、フィラエの石柱、バンクス、解読、copy、cartouche、Cleopatra
- 向く: 旅の学者が地面に置いた写しを見下ろして考える場面、紙の二つの輪と名前を上から大きく見せる画
- 向かない: 手に取って人に渡す場面（持てない）
- 置き方: `stages/mud-village` の `centre` に寝かせ、人は `centre-beside` に立たせる
- 撮り方: 紙を狙う胸までの寄り（高め）で、二つの輪と赤い字が読める。引きでは紙はほとんど見えない
- 近い物: 絵の文字とギリシャ文字の二枚組は `props/stonecopy`

地面に置いた写しを、人が見下ろして読む台本。このまま動く。

```json
{ "format": 2, "title": "柱の写し", "seed": 1,
  "cast": [{"id": "ann", "name": "旅の学者", "person": {"seed": 31, "sex": 1, "age": 35, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "柱の写し", "prop": "columncopy"}],
  "scenes": [{ "id": "s1", "title": "柱の写し", "stage": "mud-village", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "centre-beside", "it": "centre"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"},
        {"id": "e2", "do": "look", "who": "ann", "at": "it"},
        {"id": "e3", "do": "say", "who": "ann", "text": "二つ目の輪の横に、名前を書いておこう。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "it", "size": "chest", "height": "high"},
        {"id": "e5", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 1-d97272 -->
