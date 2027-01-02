# 台に立てた噛み合う歯車の組

真鍮色の歯車が木の台に立ち、大きい歯車と小さい歯車がかみ合っている。歯のかみ合う面が表を向く。裏は一枚の板で、歯の大部分を隠す。
初めの値では幅43 cm、高さ29 cmほどで、机の上に置ける。

- 使える所: JSON の台本
- 別名: 歯車、はぐるま、ギア、ギヤ、歯数、歯の数、かみ合い、機械の部品、からくり、仕掛け、機構、遊星歯車、かさ歯車、ウォームギア、ウォーム、真鍮の歯車、gears、cogwheel、gear train
- 向く: 先生が机の歯車を見せながら仕組みを語る場面、歯車がかみ合って回るところを見せる理科や技術の授業
- 向かない: ずっと回り続ける機械（回るのは1場面に1度だけ）。回る水車は `props/wheelhouse`
- 置き方: `stages/room` の `table-middle`（机の上）か、机を無し（値 table を none）にした `floor-middle`。人は `behind-table` か `floor-middle-beside`
- 撮り方: 机の上（`table-middle`）では、`from` を `front` にした胸までの寄りで、歯車の面とかみ合う歯が見える。`back` では台の板の裏が写り、歯車が隠れる
- 回し方: ひとりでに開く出来事で、約1.4秒で回る（書き方は例のとおりで、だれがするかは書かない）。回す側の歯車が1周し、ほかは歯の数の比だけ回る。手で回す動きは無い
- 近い物: ねじと締める機械は `props/packbolt`。まっすぐな歯の列に歯車が載る組は `algorithms/gear/index`（作品の JSON だけ）

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `one` | 一枚の歯車 | 歯車一つ、平歯車、spur gear | 小さい歯車が1枚だけ |
| `pair`（初め） | 二つの歯車 | 平歯車、減速機、大小の歯車、gear pair | 大小の歯車がかみ合った組 |
| `train` | 三つ並んだ歯車 | 歯車列、アイドラー、遊び歯車、gear train | 歯車が三つ、横一列にかみ合った組 |
| `planets` | 遊星歯車 | 遊星ギア、プラネタリーギア、惑星歯車、内歯車、planetary gear | 内側に歯のある大きな輪の中に、小さい歯車が並ぶ組 |
| `bevel` | かさ歯車 | 傘歯車、ベベルギア、直角の歯車、bevel gear | 斜めの歯の円錐の歯車が、軸を直角に向けてかみ合った組 |
| `worm` | ウォームギア | ウォーム歯車、ねじ歯車、ウォーム、worm gear | ねじの形の軸の上に、歯車が立つ組 |

値 `metal` は歯車の金属、`stand` は台の材料（どちらも見ていない）。`teeth`・`others` は歯の数、`module` は歯の大きさ。

先生が机の歯車を見せて話す台本。このまま動く。

```json
{ "format": 2, "title": "歯車の回り方", "seed": 1,
  "stages": {"lab": {"name": "部屋", "like": "room", "values": {"wide": 8, "deep": 6}}},
  "cast": [
    {"id": "teacher", "name": "先生", "person": {"seed": 7, "sex": -1, "age": 35, "costume": "today.office"}}],
  "props": [{"id": "wheels", "name": "歯車", "prop": "gears", "values": {"kind": "pair"}}],
  "scenes": [{ "id": "s1", "title": "部屋", "stage": "lab", "time": "day", "seen": "as-film",
    "begins": {"at": {"teacher": "behind-table", "wheels": "table-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "teacher", "size": "knees", "with": "wheels"},
        {"id": "e2", "do": "look", "who": "teacher", "at": "wheels"},
        {"id": "e3", "do": "say", "who": "teacher", "text": "歯車を、二つかみ合わせました。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "wheels", "size": "chest", "from": "front"},
        {"id": "e9", "do": "comeOpen", "what": "wheels"},
        {"id": "e5", "do": "narrate", "text": "大きい歯車と小さい歯車が、かみ合って回ります。"},
        {"id": "e6", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "teacher", "size": "chest"},
        {"id": "e8", "do": "say", "who": "teacher", "text": "よく見てくださいね。"} ] } ] }] }
```

- 遊星歯車にする: `wheels` の `values` を `{ "kind": "planets" }` にする（内側に歯のある大きな輪の中に、小さい歯車が並ぶ）

<!-- 確かめた版 3-77187a -->
