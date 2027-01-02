# 氷の槍と足元に生える氷の魔法

細長い青白い氷の槍が飛び、当たった相手の足元から角ばった結晶が何本も生える。地面には白い霜と冷気が広がり、やがて消える。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 氷の魔法、氷の槍、氷柱、つらら、凍らせる、氷漬け、結晶、霜、冷気、吹雪の呪文、足止め、ice magic、ice lance、freeze、frost
- 向く: 魔法使いが相手の足元を氷の結晶で固め、相手がのけぞる。魔法のけいこ
- 向かない: 相手が全身凍って氷像になる画（体は元のまま）。器の水が凍る実験は `props/icebowls`
- 置き方: 放つ人と相手を離して向かい合わせる。例は夜の `stages/stone-square`
- 時間: 1秒ためる。3 m 先の相手には1.4秒で当たり、3.6秒で消え終わる
- 撮り方: 二人を入れた全身で槍と結晶が見える。相手の足元は結晶に隠れ、大きくすると腰より上まで隠れる
- 値: `size` は0.6〜1.5で大きさ。`spikes` は0〜1で結晶の数。0は結晶が出ず、霜だけが広がる
- 近い物: `spells/water` は丸い水の玉と水たまり。`spells/earth` は灰色の岩。青白い槍と結晶は、こちら

師匠が弟子に氷の槍を放ち、足元に結晶が生える台本。このまま動く。

```json
{ "format": 2, "title": "氷", "seed": 1,
  "cast": [
    {"id": "master", "name": "師匠", "person": {"seed": 8, "sex": 1, "age": 60, "costume": "medieval.wizard"}},
    {"id": "pupil", "name": "弟子", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "氷", "stage": "stone-square", "time": "night", "seen": "as-film", "begins": {"at": {"master": "square", "pupil": "tower"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "master", "with": "pupil", "size": "whole"},
          {"id": "e2", "do": "cast", "who": "master", "how": "ice", "on": "pupil", "values": {"size": 0.8}},
          {"id": "e3", "do": "startle", "who": "pupil", "how": "back"},
          {"id": "e4", "do": "feel", "who": "pupil", "mood": "troubled"}
        ] },
        { "id": "b2", "events": [
          {"id": "e5", "do": "shot", "on": "pupil", "size": "knees"},
          {"id": "e6", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 大きく、結晶を多くする: `e2` に `"values": { "size": 1.5, "spikes": 1 }` を足す

<!-- 確かめた版 1-faf762 -->
