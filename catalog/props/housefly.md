# 机に止まるハエ（小さな羽虫）

黒い体に赤い目と薄い羽の、止まったまま動かないハエ。長さ1.5 cmほどで、本物の約2倍。引きでは黒い点にしか見えない。テスラが病気で音に敏感になった話のために作った物。

- 使える所: JSON の台本
- 別名: ハエ、蝿、蠅、はえ、害虫、昆虫、小さな虫、羽虫、机の虫、一匹のハエ、うるさい虫、fly、housefly、insect、bug
- 向く: 机に止まったハエに気づいて、人が気にする場面
- 向かない: ハエが飛び回る場面（動かない）
- 置き方: `stages/room` の備え付けの机の上に載せるなら `behind-table` に置き、人も `behind-table`
- 撮り方: 物を狙った高い接写でも小さい。引きや全身では見えない
- 近い物: 虫を大きく見せる図は `props/seenclose`

机のハエを人が見る台本。このまま動く。

```json
{ "format": 2, "title": "机の上のハエ", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "tesla", "name": "テスラ", "person": {"seed": 7080, "sex": 1, "age": 31, "costume": "gaslight.inventor"}}],
  "props": [{"id": "fly", "name": "ハエ", "prop": "housefly"}],
  "scenes": [{"id": "s1", "title": "部屋", "stage": "heya", "time": "day", "begins": {"at": {"tesla": "behind-table", "fly": "behind-table"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "fly", "size": "close", "height": "high"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "tesla", "size": "chest"}, {"id": "e4", "do": "look", "who": "tesla", "at": "fly"}, {"id": "e5", "do": "say", "who": "tesla", "text": "ハエの足音まで、大きく聞こえる。"}] }] }] }
```

<!-- 確かめた版 1-6f0160 -->
