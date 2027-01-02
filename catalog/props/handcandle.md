# 受け皿に載せて手に持つ、火のともったろうそく（手燭）

丸い真鍮色の受け皿に、指を掛ける輪と、灰色のろうそくが一本。先にひし形の黄色い炎がともる。人の手のひらほどの高さで、簡素な絵柄。電気の無い時代の西洋風の明かり。

- 使える所: JSON の台本
- 別名: ろうそく、蝋燭、手燭、燭台、ろうそく立て、キャンドル、灯明、灯火、蝋燭立て、明かり、candle、candlestick
- 向く: 夜の寝室や停電の部屋で、人が床の手燭を取り上げ、両手で持って歩き、別の場所に置く。机に立てた一本の炎に寄り、静かな夜の語りを始める
- 向かない: 火で周りを照らす画（周りは明るくならない）。火がともる所は `props/foldcandle`（高さ2.2 m の模型）、消える所は `props/mintglasses`
- 向かない: 両手で持つ大きさの土のランプは `props/handlamp`。大勢を数える百本の段は `props/candles`
- 置き方: 床でも机の上でも置ける。床の物は、隣の立ち位置からは取れない。机の上の物は、机の後ろの人が深くかがんで取る
- 撮り方: 持った姿は膝上の寄りがよく映る。胸までの寄りでは炎が画面の下端に来る。炎と皿は物に寄り切って撮る。全身の引きでは小さい
- 注意: 手に持つと指が受け皿に重なり、皿はほとんど見えない
- 注意: 炎は、動きの合図を送る台本でだけ、初めから小さくゆれる。合図を送ると、人はもう持ち上げられない
- 近い物: `props/oillamp` は、もっと低い土の小さな油の明かり

暗くした夜の部屋で、人が手燭を取り上げて運び、置く台本。このまま動く。

```json
{ "format": 2, "title": "夜の手燭", "seed": 1,
  "stages": { "heya": { "name": "夜の部屋", "like": "room", "values": { "style": "japanese", "table": "none" } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "candle", "name": "手燭", "prop": "handcandle" }],
  "scenes": [{ "id": "s1", "title": "夜の部屋", "stage": "heya", "time": "night", "seen": "as-film",
    "begins": { "at": { "ann": "floor-middle", "candle": "floor-middle" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "with": "candle", "size": "whole" }, { "id": "e0", "do": "light", "how": "gloom" }, { "id": "e2", "do": "pickUp", "who": "ann", "what": "candle" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "size": "knees" }, { "id": "e4", "do": "walk", "who": "ann", "to": "floor-middle-beside" }] },
      { "id": "b3", "events": [{ "id": "e5", "do": "shot", "on": "ann", "with": "candle", "size": "whole", "height": "above" }, { "id": "e6", "do": "putDown", "who": "ann", "what": "candle" }] },
      { "id": "b4", "events": [{ "id": "e7", "do": "shot", "on": "candle", "size": "close" }, { "id": "e8", "do": "wait", "long": "long" }] }] }] }
```

- 灯りのある部屋にする: `e0` を消す

<!-- 確かめた版 1-3f4864 -->
