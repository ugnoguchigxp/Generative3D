# 南の島の浜と、環の形の島に囲まれた内海

ヤシの立つ広い砂地に草がまばらに生え、青緑の静かな内海の向こうに緑の山が連なる。空から見ると、輪の形の島が内海を囲み、一か所だけ外の海へ切れている。建物は無い。

- 使える所: JSON の台本
- 別名: ラグーン、礁湖、南の島、南国の浜、ビーチ、無人島、砂浜、海辺、環の形の島、内海、入り江、ヤシの浜、漂流した島、バカンス、リゾート、tropical lagoon、beach、island
- 向く: 南の島に着いた二人や漂流した人が、浜で船を待つ場面。旅先の浜を歩く場面。島の全体を空から見せて、場所を伝える画
- 向かない: 港町や漁村のように、家や桟橋が要る浜の場面。海の見える町は `stages/seaside-town`
- 置き方: `palms`（林側）から歩いて `beach-middle` の人の隣の `beach-beside` へ来る。ほかに `sand`・`lookout`・`inland`
- 人の後ろ: 内海と対岸の緑の山、ヤシの幹。林の側を向く `grove` では、ヤシと低い茂みの林
- 撮り方: 話す顔は相手の肩越しか胸までの寄り。二人と内海は `shore`、島の全体は `island`。`above` は斜め上から、砂浜とヤシの木の向こうに内海まで入る
- 近い物: 低い砂の島から広い礁湖を見るなら `stages/atoll`、海峡の向こうの山を見るなら `stages/twin-islands`

林から歩いてきた人が、浜の相手と舟を待って話す台本。このまま動く。

```json
{ "format": 2, "title": "浜で舟を待つ", "seed": 1,
  "cast": [
    {"id": "mio", "name": "ミオ", "person": {"seed": 1, "sex": 0, "age": 25, "costume": "today.everyday"}},
    {"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 30, "costume": "today.everyday"}} ],
  "props": [],
  "scenes": [
    {"id": "s1", "title": "浜", "stage": "lagoon-island", "time": "day", "seen": "as-film", "begins": {"at": {"mio": "palms", "ken": "beach-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "mio", "to": "beach-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "look", "who": "mio", "at": "ken"},
        {"id": "e4", "do": "look", "who": "ken", "at": "mio"},
        {"id": "e5", "do": "shot", "on": "ken", "with": "mio", "how": "over-shoulder"},
        {"id": "e6", "do": "say", "who": "ken", "text": "舟は、まだ見えないね。"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "mio", "size": "chest"},
        {"id": "e8", "do": "say", "who": "mio", "text": "島のむこう側まで、見えるのにね。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "shore"},
        {"id": "e10", "do": "wait", "long": "long"} ] } ] }] }
```

- 夕方にする: 場面の `time` を `evening` にする

<!-- 確かめた版 1-d7a213 -->
