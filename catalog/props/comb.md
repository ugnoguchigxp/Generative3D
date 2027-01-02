# 赤いくし（髪にさす和風の飾りぐし）

背が丸く盛り上がった赤いくしで、背に青い帯と白い花の飾りが一つあり、下に歯が並ぶ。幅は17 cmある。着物の女の子の色合いで、平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: くし、櫛、クシ、和櫛、飾り櫛、赤い櫛、花の櫛、髪飾り、装身具、小物、身に着ける物、クシナダヒメの櫛、ヤマタノオロチの櫛、comb、hair comb、hair ornament
- 向く: 人がくしを外して手に持って見せ、また髪にさす場面。姿を変えた姫が、くしになって机に置かれる場面
- 向かない: 髪をとかす場面（使う動きは、髪にさすと外すだけ）
- 置き方: 人に初めから着けさせるか、`stages/old-house` の table に置く
- 撮り方: 胸までの寄りで手に持つくし、人への接写で髪にさしたくしが見える。引きでは小さな点になる
- 注意: 髪にさすと、持っていた時の6割ほどに小さくなり、額の横の髪に寝る。正面からは縁だけなので、斜めか横から撮る
- 近い物: 首に掛ける飾りは `props/necklace`

男が髪のくしを外して手に持ち、また髪にさす台本。

```json
{ "format": 2, "title": "くしを髪にさす", "seed": 1,
  "stages": {"zashiki": {"name": "座敷", "like": "room", "values": {"style": "japanese", "table": "none"}}},
  "cast": [{"id": "man", "name": "スサノオ", "person": {"seed": 4020, "sex": 1, "age": 28, "costume": "oldJapan.samurai", "blend": "eastAsian"}}],
  "props": [{"id": "comb", "name": "くし", "prop": "comb"}],
  "scenes": [{ "id": "s1", "title": "くしを髪にさす", "stage": "zashiki", "time": "day", "seen": "as-film",
    "begins": {"at": {"man": "floor-middle", "comb": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "chest"}, {"id": "e2", "do": "use", "who": "man", "what": "comb", "how": "take-off"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "chest"}, {"id": "e4", "do": "use", "who": "man", "what": "comb", "how": "put-on"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "close"}, {"id": "e6", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-052a21 -->
