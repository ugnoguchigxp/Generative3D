# 蓋が開く箱（木箱・宝箱・宝石箱・仕分け箱・荷箱）

平らな蓋の木箱で、背に蝶番が二つある。蓋を起こすと、底板と蓋の裏が見える。

- 使える所: JSON の台本
- 別名: 箱、木箱、小箱、櫃、衣装箱、蓋付きの箱、ふたの開く箱、開ける箱、宝箱、宝物入れ、宝石箱、仕分け箱、荷箱、つづら、葛籠、玉手箱、漆の箱、朱塗りの箱、黒塗りの箱、金の箱、鉛の箱、収納箱、道具箱、トランク、秘密の箱、形見の箱、イズンの小箱、黄金のリンゴの箱、北欧神話の宝箱、chest、box、trunk、treasure chest、jewellery box
- 向く: 座敷で箱を開けて中の手紙を見つける場面、イズンが宝箱の蓋を開け、黄金のリンゴを取り出す場面
- 向かない: 鍵を差し込んで解錠する場面。錠前は飾りで、鍵がなくても開く
- 置き方: 開ける人と同じ立ち位置の床に置く。中に手紙を置くときは、場面の初めに手紙の置き場を箱の名前にする
- 形: `kind` で平蓋の木箱、丸い蓋に鉄の帯を巻いた宝箱、赤い内張りの宝石箱、紙の名札を差す枠が付いた仕分け箱、板を張った荷箱を選べる
- 仕上げ: `stuff` は胴と蓋の材料。`lock` は錠前、`bands` は帯で、それぞれ真鍮、鉄、なしを選べる
- 中身: `thick` を大きくすると底板が厚くなる。`lining` で布を張ると内側が少し狭くなる
- 形: イズンの小箱は `kind` を `treasure`、`wide` を0.31、`deep` を0.22、`high` を0.18、`thick` を0.009にする
- 撮り方: 蓋を開けた後に真上から寄る。小箱のリンゴは箱を狙った接写で軸まで見える
- 近い物: 両手で運ぶ荷箱は `props/crate`

人が漆の箱を開け、中の手紙を見せて取り出す台本。

```json
{ "format": 2, "title": "箱の手紙", "seed": 1,
  "stages": { "zashiki": { "name": "座敷", "like": "room", "values": { "style": "japanese", "table": "none" } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "box", "name": "つづら", "prop": "chest", "values": { "stuff": "lacquer" } }, { "id": "note", "name": "手紙", "prop": "letter" }],
  "scenes": [{ "id": "s1", "title": "座敷", "stage": "zashiki", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "floor-middle", "box": "floor-middle", "note": "box" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "with": "box", "size": "whole" }, { "id": "e2", "do": "open", "who": "ann", "what": "box" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "box", "size": "chest", "height": "above" }, { "id": "e4", "do": "wait", "long": "long" }] },
      { "id": "b3", "events": [{ "id": "e5", "do": "shot", "on": "ann", "with": "box", "size": "whole" }, { "id": "e6", "do": "pickUp", "who": "ann", "what": "note" }] }] }] }
```

- 宝箱にする: `box` の `values` を `{ "kind": "treasure" }` にする
- 宝石箱にする: `box` の `values` を `{ "kind": "jewel", "lid": "panel" }` にする

<!-- 確かめた版 4-e58083 -->
