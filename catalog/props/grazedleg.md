# すりむいて血の出た足（いすにすわった人の腰から下。けがの寄りの絵）

小さな木のいすにすわった人の、腰から下と両手だけの像。片足のズボンをひざの上までまくり、すねに赤い血がすじになって流れている。上半身は無く、腰は茶色の切り口で、袖も途中で切れている。平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: けがをした足、すり傷、擦り傷、すねの傷、血の出た足、けが、負傷、脚、ひざ、まくったズボン、足の血、grazed leg、scraped shin、injured leg、wound
- 向く: ぶつけた人がズボンをまくると血が出ていた、という足だけの短い画
- 向かない: 顔や上半身を見せて人がけがを見る場面。上半身が無い。寝台の人のももの傷は `props/struckthigh`
- 置き方: `stages/room` の `floor-middle` に置き、ほかの人は出さない。腰の切り口と切れた袖が見えないように、接写で撮る
- 撮り方: 向きを指定しない接写。全身や引きでは、切れた体と浮いた手が見える
- 注意: 傷は描かれたままで、時間がたっても変わらない

足の傷を接写で見せ、語りを入れる台本。

```json
{ "format": 2, "title": "すりむいた足", "seed": 1, "stages": {"hall": {"name": "広間", "like": "room", "values": {"style": "western", "lamp": "candles", "wide": 11, "deep": 9, "high": 4.4, "wallStuff": "sage-wall", "floorStuff": "dark-floor", "table": "none"}}}, "cast": [], "props": [{"id": "leg", "name": "すりむいた足", "prop": "grazedleg"}],
  "scenes": [{ "id": "s1", "title": "すりむいた足", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"leg": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "leg", "size": "close", "how": "push-in"}, {"id": "e2", "do": "narrate", "text": "ズボンをまくると、すねに血がにじんでいます。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "leg", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-82be39 -->
