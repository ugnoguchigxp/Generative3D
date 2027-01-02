# 土の輪を積んだ素焼きのかまど（継ぎ目に砂）

赤茶の土の輪を何段も重ねた、背の低いつぼ形のかまど。輪の継ぎ目に淡い色の砂の筋が見え、下に四角い焚き口、上は丸く開いている。
大人の腰ほどの高さ。古代の人がパンを焼く土のかまどの図で、アフナイのかまどの話に使える。

- 使える所: JSON の台本
- 別名: かまど、かまども、竈、土のかまど、素焼きのかまど、窯、かま、オーブン、タンドール、パン焼き窯、炉、アフナイのかまど、タルムード、律法の議論、oven、clay oven、tandoor、Akhnai
- 向く: 古代の町でかまどの持ち主が出来を確かめる場面、輪と砂の造りを上から見せて議論を始める画
- 向かない: 火を入れて燃える様子を見せる場面（火は出ない）。焼いたパンは `props/ovenloaves`
- 置き方: `stages/stone-town` の町と中央の物と並木を無しにして床を土にし、これは `centre`、人は `centre-beside` でかまどの方を向く
- 撮り方: 全身の寄りは輪の段と焚き口が見える。高めの膝までの寄りは上の丸い口、真上の胸の寄りは中の穴だけになる

古代の人が新しいかまどを眺める台本。このまま動く。

```json
{ "format": 2, "title": "土のかまど", "seed": 1,
  "stages": {"yard": {"name": "土の庭", "like": "stone-town", "values": {"town": "none", "centre": "none", "trees": "none", "floor": "earth", "lamps": "none", "beyond": "hills", "benches": 0, "bins": 0, "planters": 0, "tables": 0}}},
  "cast": [
    {"id": "maker", "name": "かまどの持ち主", "person": {"seed": 44, "sex": 1, "age": 45, "costume": "ancient.craftsman"}}],
  "props": [{"id": "oven", "name": "かまど", "prop": "ringoven"}],
  "scenes": [{ "id": "s1", "title": "庭", "stage": "yard", "time": "day", "seen": "as-film",
    "begins": {"at": {"maker": "centre-beside", "oven": "centre"}, "faces": {"maker": "oven"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "maker", "size": "whole", "with": "oven"},
        {"id": "e2", "do": "look", "who": "maker", "at": "oven"},
        {"id": "e3", "do": "say", "who": "maker", "text": "これが、新しいかまどだ。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "oven", "size": "knees", "height": "high"},
        {"id": "e5", "do": "narrate", "text": "土の輪を重ね、すきまに砂をはさんでいます。"},
        {"id": "e6", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "maker", "size": "chest"},
        {"id": "e8", "do": "say", "who": "maker", "text": "さて、使ってもよいだろうか。"} ] } ] }] }
```

<!-- 確かめた版 1-1f1ec4 -->
