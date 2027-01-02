# 台に立てた素焼きのランプ（燭台のような油の明かり）

ひじほどの高さの細い木の台に、丸い素焼きのランプが載る。人がともすと黄色いしずく形の火が現れ、ゆれ続ける。
元は11世紀のイブン・アル・ハイサムが、夜にランプをいくつか置いて光を調べた実験の話。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: ランプ、油ランプ、明かり、灯火、灯明、燭台、ランプ台、素焼きのランプ、火をともす、光の実験、イブン・アル・ハイサム、lamp、oil lamp、lamp stand
- 向く: 夜の中庭で昔の学者が台のランプに両手で火をともす場面
- 向かない: ランプを持って歩く場面（運べない）。手に持つのは `props/handlamp`
- 置き方: `stages/stone-town`（`town` は `adobe`、夜）で、ともす人と同じ `left` に置くと、人が後ろに立つ
- 撮り方: ともす手元は、人を狙う膝までの寄り。火とランプと人は、全身の寄りでそろう。物だけを狙う接写では台の柱しか映らない
- 時間: 合図から0.3秒で火が付き、その後もゆれ続ける

イブン・アル・ハイサムが夜の中庭で台のランプをともす台本。

```json
{ "format": 2, "title": "ランプをともす", "seed": 1,
  "stages": {"court": {"name": "夜の中庭", "like": "stone-town", "values": {"town": "adobe", "floor": "earth", "trees": "none", "centre": "none", "lamps": "none", "benches": 0, "bins": 0, "planters": 0, "tables": 0, "bollards": 0, "bench": "none", "beyond": "none", "border": "wall"}}},
  "cast": [{"id": "haytham", "name": "イブン・アル・ハイサム", "person": {"seed": 9650, "sex": 1, "age": 58, "costume": "ancient.teacher", "hair": {"hat": "turban", "kind": "short", "hatColour": "#d9d2c0", "grey": 0.42}, "look": {"beard": "full", "skin": 0.3}}}],
  "props": [{"id": "lamp", "name": "台のランプ", "prop": "lampstand"}],
  "scenes": [{ "id": "s1", "title": "夜の中庭", "stage": "court", "time": "night", "seen": "as-film", "begins": {"at": {"haytham": "left", "lamp": "left"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "haytham", "size": "knees"}, {"id": "e2", "do": "open", "who": "haytham", "what": "lamp"}, {"id": "e3", "do": "narrate", "text": "台のランプに、火をともします。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "haytham", "with": "lamp", "size": "knees"}, {"id": "e5", "do": "say", "who": "haytham", "text": "一つ、つきました。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "haytham", "size": "whole"}, {"id": "e7", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-9f3f5b -->
