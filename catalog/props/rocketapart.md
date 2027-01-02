# 浜でばらしたロケット（台に載せた胴と部品、ヤシの木2本）

木の台に横たえた白い胴、紺の大きな輪、台に立てたエンジン、一列の小さな部品が、ヤシの木2本の下に並ぶ。幅8 mで、木は人の倍ほどの高さ。平らな陰影の簡素な絵柄で、2008年にファルコン1を島で直した話で使う作り物。

- 使える所: JSON の台本
- 別名: ばらしたロケット、分解したロケット、ロケットの修理、組み立て中のロケット、整備中のロケット、部品を並べる、ロケットの胴、タンク、南の島の作業場、ヤシの浜、浜辺でばらす、disassembled rocket、rocket repair、rocket parts
- 向く: 打ち上げの前に、浜で機体を分解して直す場面
- 向かない: 部品が外れる、組み上がる動き（動かない）
- 置き方: 屋外の `back` に置く。`stages/seaside-town` の町を無し（`town` を none）にすると浜になる。ヤシの木は物に含まれる
- 撮り方: 物を狙った全身の寄りで胴と部品が入る。接写は胴の表面が画面を占める
- 注意: 物のある所には人が立てない
- 近い物: 壊れて散らばった後は `props/wreck`

浜で部品を見て話す台本。このまま動く。

```json
{ "format": 2, "title": "ばらして直す", "seed": 1,
  "stages": {"island": {"name": "南の島", "like": "seaside-town", "values": {"town": "none", "floor": "sand", "border": "none", "trees": "none", "lamps": "none", "benches": 0, "planters": 0, "bins": 0, "bollards": 0, "tables": 0, "puddles": 0, "snow": 0, "beyond": "sea"}}},
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 5014, "sex": 1, "age": 34, "wear": {"top": "tee", "over": "none", "bottom": "chinos", "shoes": "sneakers"}}}],
  "props": [{"id": "apart", "name": "ロケット", "prop": "rocketapart"}],
  "scenes": [{"id": "s1", "title": "浜", "stage": "island", "time": "day", "begins": {"at": {"apart": "back", "ken": "left"}, "faces": {"ken": "apart"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "apart", "size": "whole"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e4", "do": "look", "who": "ken", "at": "apart"}, {"id": "e5", "do": "say", "who": "ken", "text": "部品を全部並べて、一つずつ確かめよう。"}] }] }] }
```

<!-- 確かめた版 1-128602 -->
