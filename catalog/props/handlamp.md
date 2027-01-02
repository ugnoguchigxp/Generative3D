# 両手で持つ素焼きのランプ（火のともった土の明かり）

平たく丸い素焼きのランプの先に、黄色いしずく形の大きな火がともり、ゆれ続ける。奥行き約27 cmで、両手で持つ大きさ。
元は11世紀のイブン・アル・ハイサムの光の実験の話に使う、動かして見せる明かり。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: ランプ、手持ちランプ、油ランプ、油灯、ヘスティアの灯火、ヘスティアの油灯、炉の女神のランプ、Hestia、明かり、灯火、灯明、ともしび、素焼きのランプ、夜道の明かり、持ち歩く灯り、lamp、oil lamp、clay lamp、lantern
- 向く: 夜の中庭で昔の人がランプを両手で持ち、火をともしたまま歩く場面。炉の女神ヘスティアが両手で器を支え、腹の前で灯火を持つ場面
- 向かない: 火を消したり、ともし直したりする場面（持つと置くだけ）。ともす所は `props/lampstand`
- 置き方: `stages/stone-town`（`town` は `adobe`、夜）で、初めから人に持たせる
- 撮り方: 持って立つ姿と歩く姿は、人を狙う膝までの寄りか全身の寄りで、顔と火がそろう
- 近い物: 手のひらに載る小さな土のランプは `props/oillamp`

イブン・アル・ハイサムがランプを持って夜の中庭を歩く台本。

```json
{ "format": 2, "title": "ランプを持って歩く", "seed": 1,
  "stages": {"court": {"name": "夜の中庭", "like": "stone-town", "values": {"town": "adobe", "floor": "earth", "trees": "none", "centre": "none", "lamps": "none", "benches": 0, "bins": 0, "planters": 0, "tables": 0, "bollards": 0, "bench": "none", "beyond": "none", "border": "wall"}}},
  "cast": [{"id": "haytham", "name": "イブン・アル・ハイサム", "person": {"seed": 9650, "sex": 1, "age": 58, "costume": "ancient.teacher", "hair": {"hat": "turban", "kind": "short", "hatColour": "#d9d2c0", "grey": 0.42}, "look": {"beard": "full", "skin": 0.3}}}],
  "props": [{"id": "lamp", "name": "手のランプ", "prop": "handlamp"}],
  "scenes": [{ "id": "s1", "title": "夜の中庭", "stage": "court", "time": "night", "seen": "as-film", "begins": {"at": {"haytham": "centre", "lamp": "haytham"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "haytham", "size": "knees"}, {"id": "e2", "do": "say", "who": "haytham", "text": "このランプを持って、歩きます。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "haytham", "size": "whole", "how": "follow"}, {"id": "e4", "do": "walk", "who": "haytham", "to": "left"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "haytham", "size": "knees"}, {"id": "e6", "do": "say", "who": "haytham", "text": "火は、まだ燃えています。"}]} ] }] }
```

<!-- 確かめた版 2-ff1d2a -->
