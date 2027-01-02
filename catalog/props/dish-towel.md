# 台を拭く、畳んだふきん

白っぽい布を四角く畳んだふきんで、端に紺の線が二本ある。手のひらに乗る大きさで、片手で持ち、台の上を往復させて拭ける。平らで簡素な絵柄のため、手に持つと小さな札のようにも見える。

- 使える所: JSON の台本
- 別名: ふきん、布巾、布きん、台ふきん、台拭き、拭く布、畳んだ布、タオル、食器ふき、dish towel、dishcloth、cloth
- 向く: 食事の後の片付けや掃除で、台所の人がテーブルや食器のまわりを拭く。床にこぼした物を、しゃがんで拭く。ポケットから畳んだ布を出して、またしまう
- 向かない: 四つんばいで押して進む雑巾がけ、布を広げて振る、首に掛ける、ふきんを水で洗う場面
- 向かない: 汚れが落ちて台がきれいになる画。拭いても見た目は変わらない
- 置き方: `stages/kitchen` なら、食卓は `dining`、調理台は `sink` に立って拭く。部屋では、人と台と同じ立ち位置に置くと、台の上に載る
- 撮り方: 拭く手は膝までの寄りで撮る。人を胸までの寄りで撮ると、かがんだ頭だけになり、手もふきんも映らない
- 時間: 拭くのは約6秒、ポケットから出すのは3秒、しまうのは約3秒
- 近い物: 丸めた大きめの布を両手で持ち、水で洗うのは `props/laundry`。こちらは片手で台を拭く

人が台の上のふきんを取り、台を拭いて置く台本。このまま動く。

```json
{ "format": 2, "title": "食後の拭き掃除", "seed": 1,
  "stages": { "diner": { "name": "食堂", "like": "room", "values": { "table": "none" } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "desk", "name": "台", "prop": "table" }, { "id": "cloth", "name": "ふきん", "prop": "dish-towel" }],
  "scenes": [{ "id": "s1", "title": "食堂", "stage": "diner", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "floor-middle", "desk": "floor-middle", "cloth": "floor-middle" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "size": "whole" }, { "id": "e2", "do": "pickUp", "who": "ann", "what": "cloth" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "size": "knees" }, { "id": "e4", "do": "use", "who": "ann", "what": "cloth", "how": "wipe" }] },
      { "id": "b3", "events": [{ "id": "e5", "do": "shot", "on": "ann", "size": "whole" }, { "id": "e6", "do": "putDown", "who": "ann", "what": "cloth" }] }] }] }
```

- まな板を拭く: `props` に `{ "id": "board", "name": "まな板", "prop": "cutting-board" }` を足し、`begins` で `board` を `floor-middle`、`cloth` を `ann` にする。`b1` と `b3` を消し、`e4` に `"on": "board"` を足す
- ポケットから出す: `begins` の `cloth` を `ann` にし、`begins` に `"are": { "cloth": "kept" }` を足して、`e2` を `{ "id": "e2", "do": "use", "who": "ann", "what": "cloth", "how": "take-out" }` にする

<!-- 確かめた版 1-faa91f -->
