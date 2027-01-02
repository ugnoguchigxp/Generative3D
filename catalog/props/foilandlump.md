# 薄いアルミ箔と砕けたヒ素のかたまり（名札付きの台）

木の台の左に、折り目が付いて角の浮いた銀白色の薄い箔、右に大小の灰色のかたまりと金づちが載る。
台の手前に「アルミ」と「ヒ素」の名札が下がる。台の幅1.64 m、高さ0.93 m。面の角ばった簡素な絵柄で、何も動かない。

- 使える所: JSON の台本
- 別名: アルミ箔、アルミホイル、アルミニウム、ヒ素、砒素、金属、毒、元素、性質の違い、展性、もろい、金づちで砕いた石、化学、理科の実験台、aluminium foil、arsenic、metals
- 向く: 性質の違う二つの元素を、名札を見せて比べる場面。机の後ろの人が台を見て、二つは似ていないと話す場面
- 向かない: 金づちで打って砕く、箔を折る場面（動かない）。手で持つ槌は `props/hammer`
- 置き方: `stages/room`（幅6.8 m、奥行き6 m）の `inside-door`。向きを指定せずに撮ると名札が読める
- 撮り方: 胸までの寄りと膝までの寄りで、名札と載った物が読める。接写は名札が切れる。全身の寄りは手前の人が端にかかる
- 近い物: アルミ箔から原子の模型に寄る物は `props/atomfoil`

書斎で、台の二つを映して、人が違いを話す台本。このまま動く。

```json
{ "format": 2, "title": "似ていない二つ", "seed": 1, "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "western", "wide": 6.8, "deep": 6, "high": 3.2, "table": "wood"}}},
  "cast": [{"id": "dmitri", "name": "ドミトリー", "person": {"seed": 18340, "sex": 1, "age": 40, "hair": {"hat": "none"}, "wear": {"top": "shirtVest", "over": "longCoat", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "none"}, "look": {"beard": "longFull"}}}], "props": [{"id": "unlike", "name": "アルミとヒ素", "prop": "foilandlump"}],
  "scenes": [{"id": "s1", "title": "似ていない二つ", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"unlike": "inside-door", "dmitri": "behind-table"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "unlike", "size": "chest"}, {"id": "e2", "do": "sit", "who": "dmitri", "on": "table-seat", "already": true}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "dmitri", "size": "chest"}, {"id": "e5", "do": "look", "who": "dmitri", "at": "unlike"}, {"id": "e6", "do": "say", "who": "dmitri", "text": "アルミとヒ素は、似ていない。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "unlike", "size": "chest"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-4125a1 -->
