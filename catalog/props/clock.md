# 街頭の柱時計（広場や駅前に立つ四面の時計）

黒っぽい細い鉄の柱の上に四角い箱があり、四つの面の白い文字盤が同じ時刻を指す。
数字は無く、目盛りと二本の黒い針だけ。高さ3.8 m。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 柱時計、時計塔、ポール時計、街角の時計、広場の時計、駅前の時計、公園の時計、屋外時計、四面時計、street clock、post clock、clock
- 向く: 駅前や広場で、約束の時刻を文字盤で見せる画
- 向かない: 針が進む場面（止まったまま）。針の動く机の時計は `props/deskclock`
- 置き方: 地面に置く。`stages/station-front` では人を `forecourt`、時計を `forecourt-beside` にすると並んで立つ
- 値: `hour` は指す時刻（0〜12。3で3時、初めは10時9分ごろ）。`high`（2.6〜4 m）、`face` は文字盤の幅（0.4〜0.95 m）
- 撮り方: 全身の寄りや引きなら、柱の根元から文字盤まで入る。胸までの寄りは文字盤の上が切れる

駅前の時計が3時を指すのを、人と見せる台本。このまま動く。

```json
{ "format": 2, "title": "駅前の柱時計", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "clock", "name": "柱時計", "prop": "clock", "values": {"hour": 3}}],
  "scenes": [{ "id": "s1", "title": "駅前の柱時計", "stage": "station-front", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "forecourt", "clock": "forecourt-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "clock", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "もう3時です。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "clock", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-bbb9e2 -->
