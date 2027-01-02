# 塩で歯をこする道具（塩の皿、つまようじ、たたんだ布）

青い輪の入った白い皿に粗い塩が盛られ、粒が少しこぼれる。そばに細いつまようじと、青い線の入ったたたんだ布がある。
1683年の歯の手入れの道具。横38 cmほどの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 塩の皿、粗塩、塩、つまようじ、爪楊枝、楊枝、歯の掃除、歯磨き、口の手入れ、身だしなみ、衛生、昔の暮らし、レーウェンフック、salt、toothpick
- 向く: 毎朝塩で歯をこすり、楊枝と布で掃除すると話す場面。昔の口の手入れの道具を机の上で見せる画
- 向かない: 手に取って歯をこする動作。抜いた歯を皿に載せて見せる画は `props/toothdish`
- 置き方: `stages/room`（値 table は wood）の机の `table-middle`、人は `behind-table`。
- 撮り方: 人を狙う膝までの寄りを front で撮ると顔と皿が映る（皿は小さい）。物は、高さ high の接写で三つとも大きく映る
- 時間: 動かない。手に取ることもできない

レーウェンフックが自分の歯の手入れを話す台本。このまま動く。

```json
{ "format": 2, "title": "歯のそうじ", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"table": "wood"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "saltdish", "name": "塩と楊枝と布", "prop": "saltdish"}],
  "scenes": [{ "id": "s1", "title": "歯のそうじ", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "saltdish": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "毎朝、塩で歯をこすります。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "saltdish", "height": "high", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "食事のあとは、楊枝と布を使います。"}]}] }] }
```

- 机ごと少し引いて見せる: 2拍目の `size` を `"chest"` にする

<!-- 確かめた版 1-88b91d -->
