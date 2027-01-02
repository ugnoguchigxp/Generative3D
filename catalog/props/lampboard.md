# ランプをかくす板（二本の足で立つ、木枠の板のついたて）

木の枠に青緑の板を張り、淡いひし形を三つ並べた板で、二本の足で立つ。高さ約1.3 m。面の平らな簡素な絵柄。
元は11世紀のイブン・アル・ハイサムの、光を一つずつさえぎる実験を見せる話の道具で、板の形と模様は作り物。

- 使える所: JSON の台本
- 別名: 板、ついたて、衝立、目隠しの板、仕切り板、ランプを隠す板、光をさえぎる板、遮光板、立て板、木の板、光の実験、screen、board、shade
- 向く: 学者がランプのそばへ板を運んで立て、光をさえぎる実験をする場面
- 向かない: 板に字や絵を書いて見せる場面（姿は変えられない）
- 置き方: `stages/stone-town`（値 `town` を `adobe`）で `props/nightdoor`（値 `does` を `shut`）を `centre-beside` に置く。板は人に持たせ、`left` へ歩いて置く
- 撮り方: 置いた後は、板を狙った全身の寄りで、人と板とランプが入る。人を狙った胸までの寄りは、板の上の端だけが写る
- 注意: 持っている板は体の前に立つので、向きを指定しない寄りでは人の顔が隠れる。台詞は置いてから言う
- 近い物: 上に灯るランプの台は `props/lampstand`

学者が板を運び、ランプのそばに立てる。このまま動く。

```json
{ "format": 2, "title": "板でランプをかくす", "seed": 1,
  "stages": {"court": {"name": "土壁の中庭", "like": "stone-town", "values": {"town": "adobe", "floor": "earth", "gaps": 0.5, "trees": "none", "centre": "none", "lamps": "none", "benches": 0, "bins": 0, "planters": 0, "tables": 0, "bollards": 0, "bench": "none", "beyond": "none", "border": "wall"}}},
  "cast": [{"id": "man", "name": "学者", "person": {"seed": 9650, "sex": 1, "age": 58, "costume": "ancient.teacher"}}],
  "props": [{"id": "door", "name": "二枚とびら", "prop": "nightdoor", "values": {"does": "shut"}}, {"id": "board", "name": "板", "prop": "lampboard"}],
  "scenes": [{ "id": "s1", "title": "板でランプをかくす", "stage": "court", "time": "evening", "seen": "as-film", "begins": {"at": {"door": "centre-beside", "man": "centre", "board": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "whole"}, {"id": "e2", "do": "walk", "who": "man", "to": "left"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "knees"}, {"id": "e4", "do": "putDown", "who": "man", "what": "board"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "board", "size": "whole", "with": "man"}, {"id": "e6", "do": "say", "who": "man", "text": "この板で、ランプを一つかくしてみよう。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "man", "size": "chest"}, {"id": "e8", "do": "say", "who": "man", "text": "どの光が消えるかな。"}]} ] }] }
```

<!-- 確かめた版 1-61d1cc -->
