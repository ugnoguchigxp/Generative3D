# 床に広げた、ふわふわの白いマット

白いマットが平らに寝た形で、縫い目の四角いふくらみと、少し持ち上がった所がある。幅 0.66 m、奥行き 0.50 m。

- 使える所: JSON の台本
- 別名: マット、敷いたマット、広げたマット、ふわふわのマット、敷きパッド、詰め物、緩衝材、断熱材、防音材、白い敷物、fluffy mat、padding
- 向く: 電池の工場の床に布のマットを敷いて広げ、人が見下ろし、大きさや使い道を話す場面
- 向かない: 両手で持って見せる画。持つ形は `props/fluff`
- 置き方: `stages/room`（`style` を `warehouse`、幅12 m、奥行き10 m、机を無し）で、`floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 床の物を狙った胸までを高い位置から撮ると、四角いふくらみが読める。引きでは小さい
- 近い物: 模様のある敷物は `props/rug`

アンが床のマットを見下ろす台本。このまま動く。

```json
{ "format": 2, "title": "広げたマット", "seed": 1,
  "stages": {"factory": {"name": "工場", "like": "room", "values": {"style": "warehouse", "wide": 12, "deep": 10, "high": 5, "windows": 0, "sun": "none", "table": "none", "wallStuff": "white-wall", "dado": "white-wall", "lamps": 8}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "mat", "name": "マット", "prop": "fluffspread"}],
  "scenes": [
    { "id": "s1", "title": "マットを見下ろす", "stage": "factory", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "floor-middle-beside", "mat": "floor-middle"}, "faces": {"ann": "mat"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "mat"},
          {"id": "e2", "do": "look", "who": "ann", "at": "mat"},
          {"id": "e3", "do": "say", "who": "ann", "text": "床に広げると、こんなに大きい。"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "mat", "size": "chest", "height": "high"},
          {"id": "e5", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-523061 -->
