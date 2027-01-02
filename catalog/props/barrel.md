# ふたの閉じた木の樽（酒樽・ワイン樽）

縦の板を並べ、たがを3か所に巻いた、ふたの閉じた樽。高さ約42 cmで大人の膝ほど。初めは明るい木の色で、ほんの少し胴がふくらむ。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 樽、たる、酒樽、さかだる、ワイン樽、ビール樽、水樽、木の樽、木の容器、入れ物、酒、酒蔵の樽、運ぶ荷、sake barrel、wine barrel、barrel、cask、keg
- 向く: 酒造りをした人が、抱える樽を相手に渡す場面、樽を両腕で抱えてゆっくり運ぶ場面
- 向かない: ふたを開けて中をのぞく、栓から注ぐ場面（開かず、栓も無い）。水を張った器を見せるなら `props/tub`
- 置き方: 床に立てて置き、抱える人と同じ立ち位置にする。作品では `stages/river-bank` の `bank` などに置く
- 持ち方: 両手で脇を抱え、胸の下で運び、歩ける
- 撮り方: 床から拾うのは、人を上から前向きの全身で撮る。抱えて話す、渡すのは、ひざから上の寄りで顔と樽が入る
- 近い物: 持ち手が二つある土の器は `props/waterjar`

| 値 | 姿 |
| --- | --- |
| `belly` 0 | まっすぐな胴。日本の酒樽向き |
| `belly` 0.2 | 中ほどがふくらむ。ワイン樽向き |
| `hoops` の `bamboo` | 茶色のたが |
| `hoops` の `iron` | 黒っぽい鉄のたが |

川の土手で、老人が酒の樽を抱え、若い男に渡す台本。

```json
{ "format": 2, "title": "酒の樽を引き受ける", "seed": 1,
  "cast": [
    {"id": "father", "name": "アシナヅチ", "person": {"seed": 4021, "sex": 1, "age": 72, "costume": "oldJapan.farmer", "blend": "eastAsian"}},
    {"id": "susanoo", "name": "スサノオ", "person": {"seed": 4020, "sex": 1, "age": 28, "costume": "oldJapan.samurai", "blend": "eastAsian"}}],
  "props": [{"id": "barrel", "name": "酒の樽", "prop": "barrel", "values": {"belly": 0, "high": 0.44, "wide": 0.38}}],
  "scenes": [{ "id": "s1", "title": "酒の樽を引き受ける", "stage": "river-bank", "time": "day", "seen": "as-film", "begins": {"at": {"father": "bank", "barrel": "bank", "susanoo": "bank-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "father", "size": "whole", "height": "above", "from": "front"},
        {"id": "e2", "do": "pickUp", "who": "father", "what": "barrel"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "father", "size": "knees"},
        {"id": "e4", "do": "say", "who": "father", "text": "よい酒ができましたぞ。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "father", "with": "susanoo", "size": "knees"},
        {"id": "e6", "do": "give", "who": "father", "what": "barrel", "to": "susanoo"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "susanoo", "size": "knees"},
        {"id": "e8", "do": "say", "who": "susanoo", "text": "私が運ぼう。"}] }] }] }
```

- ワイン樽にする: `values` を `{ "belly": 0.2, "hoops": "iron", "wood": "oak" }` にする

<!-- 確かめた版 2-4f9275 -->
