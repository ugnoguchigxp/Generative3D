# 時計皿の上の銀色の一粒とピンセット（取れたての金属）

深い緑の四角い布に浅い丸い皿があり、まん中に銀色の小さな粒が1つ、脇にピンセットが置いてある。
幅20 cmの机の上の小物。19世紀に新しく取り出された金属の、最初のわずかな量を見せる小道具。何も動かない。

- 使える所: JSON の台本
- 別名: 時計皿、小皿、粒、金属の粒、一粒、かけら、銀色の粒、新しい元素、ガリウム、試料、標本、サンプル、ピンセット、化学、発見、grain、watch glass、sample、tweezers
- 向く: 化学者が、苦労して取り出した金属はこれだけだと、机の上の一粒を見せる場面。ごくわずかな量を語る接写
- 向かない: ピンセットで粒をつまむ場面（動かない）。粒を天びんの皿にのせて量るのは `props/labbalance`
- 置き方: `stages/room`（幅7.6 m、奥行き6 m）の `behind-table-beside`。机の上に載り、人は `behind-table` に座る
- 撮り方: 接写で皿と粒とピンセットが分かる。胸までの寄りでは小さく、全身の寄りでは点のようになる
- 近い物: 盆の上で六つのかけらが一つに集まる物は `props/sixgrains`

実験室の机の一粒を映して、人が話す台本。このまま動く。

```json
{ "format": 2, "title": "銀色のかけら", "seed": 1, "stages": {"lab": {"name": "実験室", "like": "room", "values": {"style": "western", "wide": 7.6, "deep": 6, "high": 3.2, "table": "wood"}}},
  "cast": [{"id": "paul", "name": "ポール", "person": {"seed": 1838, "sex": 1, "age": 40, "hair": {"kind": "sidePart", "hat": "none"}, "wear": {"top": "shirtVest", "over": "none", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "bibApron"}, "look": {"beard": "bigMoustache"}}}], "props": [{"id": "grain", "name": "かけらの皿", "prop": "graindish"}],
  "scenes": [{"id": "s1", "title": "銀色のかけら", "stage": "lab", "time": "day", "seen": "as-film", "begins": {"at": {"grain": "behind-table-beside", "paul": "behind-table"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "grain", "size": "close"}, {"id": "e2", "do": "sit", "who": "paul", "on": "table-seat", "already": true}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "paul", "size": "chest", "with": "grain"}, {"id": "e5", "do": "look", "who": "paul", "at": "grain"}, {"id": "e6", "do": "say", "who": "paul", "text": "これが、新しい金属の一粒です。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "grain", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-4e3587 -->
