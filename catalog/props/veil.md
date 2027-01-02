# ベール（花嫁や女性がかぶる、顔の透ける薄い布）

手や床では、畳んだ薄い布で、幅40 cmほど。かぶると頭から顔の前へ垂れ、顔は布ごしに透けて見える。顔から上へめくることも、下ろすこともできる。色は白など4色。

- 使える所: JSON の台本
- 別名: ヴェール、花嫁のベール、面紗、かぶり物、かぶりもの、顔を隠す布、薄布、ウェディングベール、wedding veil、被衣、花嫁衣装、嫁入り、変装、veil、bridal veil、bride
- 向く: 結婚式や婚礼の支度で花嫁にベールをかぶせる場面、花嫁が自分でめくって顔を見せる場面、顔を伏せて人目を避ける場面（顔は透けて分かる）
- 向かない: 口と鼻だけを覆う場面（`props/airmask` は手術のマスク）。風になびく布（揺れない）
- 置き方: 初めから着けるなら、置き場に人を指定する。床や台に置くと畳んだ布になる。帽子や頭布のある衣装は、帽子を外す
- 動き: かぶせる（別の人にも）、外す、めくる、下ろす。かぶせると相手はかがむ。めくると顔が全部見え、布は頭の後ろに残る
- 撮り方: かぶった人への胸までの寄りや接写で、顔と布が分かる。全身では白く小さく見える。床の布は字幕の裏になりやすいので、高い位置から撮る
- 注意: `medieval.noblewoman` は白い頭布が付いていて、かぶせる前からベールに見える。髪の指定で帽子を無しにする
- 近い物: 頭だけを覆う白い頭布は小道具でなく、衣装 `medieval.noblewoman` に付いている

ベールを着けた花嫁が、自分でめくって顔を見せ、また下ろす台本。このまま動く。

```json
{ "format": 2, "title": "花嫁のベール", "seed": 1,
  "stages": { "ie": { "name": "部屋", "like": "room", "values": { "table": "none", "style": "medieval" } } },
  "cast": [{ "id": "mia", "name": "花嫁", "person": { "seed": 13, "sex": 0, "age": 22, "costume": "medieval.noblewoman", "hair": { "hat": "none" } } },
    { "id": "eva", "name": "姉", "person": { "seed": 15, "sex": 0, "age": 30, "costume": "medieval.townsfolk" } }],
  "props": [{ "id": "veil", "name": "花嫁のベール", "prop": "veil", "values": { "long": "chest" } }],
  "scenes": [
    { "id": "s1", "title": "花嫁のベール", "stage": "ie", "time": "day", "seen": "as-film",
      "begins": { "at": { "mia": "floor-middle", "eva": "floor-middle-beside", "veil": "mia" } },
      "beats": [
        { "id": "b4", "events": [{ "id": "e7", "do": "shot", "on": "mia", "size": "chest" }, { "id": "e8", "do": "say", "who": "mia", "text": "もう、時間かしら。" }] },
        { "id": "b5", "events": [{ "id": "e9", "do": "shot", "on": "mia", "size": "chest" }, { "id": "e10", "do": "use", "who": "mia", "what": "veil", "how": "lift" }] },
        { "id": "b6", "events": [{ "id": "e11", "do": "shot", "on": "mia", "size": "close" }, { "id": "e12", "do": "say", "who": "mia", "text": "これで、よく見える。" }] },
        { "id": "b7", "events": [{ "id": "e13", "do": "shot", "on": "mia", "size": "close" }, { "id": "e14", "do": "use", "who": "mia", "what": "veil", "how": "lower" }] }] }] }
```

- 丈を変える: `values` の `long` を `lips`（口元まで）か `chin`（あごの下まで）にする
- 色を変える: `values` に `"colour": "red"` を足す（`cream`・`grey` もある）
- 姉がかぶせる: `begins` の `veil` を `"floor-middle-beside"` にし、始めに、姉が拾う拍（`pickUp`）と、花嫁にかぶせる拍（`"how": "put-on", "on": "mia"`）を足す

<!-- 確かめた版 2-923a0f -->
