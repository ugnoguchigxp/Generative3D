# 両手で持つ、ふわふわの白いマット（縫い目で四角に区切った詰め物）

白い厚みのあるマットで、縫い目で四角いふくらみに分かれる。幅 0.58 m、高さ 0.37 m の簡素な描き方。

- 使える所: JSON の台本
- 別名: マット、電池の緩衝材、ふかふかのマット、白いマット、詰め物、緩衝材、断熱材、防音材、綿のマット、当て物、クッション材、パッド、fluffy mat、padding
- 向く: 工場で人がマットを手に持ち、「これは何のためにあるのか」と考える場面
- 向かない: 床に平らに広げて見せる画。広げた形は `props/fluffspread`
- 置き方: `stages/room`（`style` を `warehouse`、幅12 m、奥行き10 m、机を無し）で、`floor-middle` の人に初めから持たせる
- 撮り方: 膝までの寄りで人の顔と持ったマットが入る。胸までは下でマットが切れる

アンが持ったマットを見て考え、下に置く台本。このまま動く。

```json
{ "format": 2, "title": "ふわふわのマット", "seed": 1,
  "stages": {"factory": {"name": "工場", "like": "room", "values": {"style": "warehouse", "wide": 12, "deep": 10, "high": 5, "windows": 0, "sun": "none", "table": "none", "wallStuff": "white-wall", "dado": "white-wall", "lamps": 8}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "mat", "name": "マット", "prop": "fluff"}],
  "scenes": [
    { "id": "s1", "title": "マットを見る", "stage": "factory", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "floor-middle", "mat": "ann"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ann", "size": "knees"},
          {"id": "e2", "do": "look", "who": "ann", "at": "mat"},
          {"id": "e3", "do": "say", "who": "ann", "text": "このマットは、何のためにあるんだろう。"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "mat", "size": "chest"},
          {"id": "e5", "do": "wait", "long": "long"}] },
        { "id": "b3", "events": [
          {"id": "e6", "do": "shot", "on": "ann", "size": "whole"},
          {"id": "e7", "do": "putDown", "who": "ann", "what": "mat"},
          {"id": "e8", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 2-803375 -->
