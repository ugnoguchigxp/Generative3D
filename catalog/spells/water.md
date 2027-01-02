# 手から放つ魔法の水の玉

透きとおった水色の玉が手の前で揺れ、尾を引いて飛び、相手に当たってしぶきに砕ける。足元に水たまりが広がり、やがて消える。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 水の魔法、水の玉、水球、水鉄砲、水をかける、ウォーターボール、頭を冷やす、ずぶぬれ、水しぶき、水たまり、water magic、water ball、splash
- 向く: 師匠が弟子に水をかけて懲らしめ、弟子がのけぞる。魔法のけいこ
- 向かない: 服や髪がぬれたままになる画（相手は元の姿）。流れる川は `stages/river-bank`
- 置き方: 放つ人と相手を離して向かい合わせる。例は昼の `stages/stone-square`
- 時間: 1秒ためる。3 m 先の相手には1.6秒で当たり、3.8秒で消え終わる
- 撮り方: 二人を入れた全身で玉と水たまりが見える。当たる瞬間は相手の顔がしぶきに隠れ。のけぞった相手は画面の端に寄るが、体は切れない
- 値: `size` は0.6〜1.5で大きさ。`splash` は0〜1で飛び散るしずくの量
- 近い物: `spells/ice` は細い槍が飛んで結晶が立つ。丸い玉と水たまりは、こちら。燃える玉は `spells/fire`

師匠が弟子に水の玉を放ち、弟子がのけぞる台本。このまま動く。

```json
{ "format": 2, "title": "水", "seed": 1,
  "cast": [
    {"id": "master", "name": "師匠", "person": {"seed": 8, "sex": 1, "age": 60, "costume": "medieval.wizard"}},
    {"id": "pupil", "name": "弟子", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "水", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at": {"master": "square", "pupil": "tower"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "master", "with": "pupil", "size": "whole"},
          {"id": "e2", "do": "cast", "who": "master", "how": "water", "on": "pupil"},
          {"id": "e3", "do": "startle", "who": "pupil", "how": "back"},
          {"id": "e4", "do": "feel", "who": "pupil", "mood": "surprised"}
        ] },
        { "id": "b2", "events": [
          {"id": "e5", "do": "shot", "on": "pupil", "size": "whole"},
          {"id": "e6", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 大きく、しぶきを多くする: `e2` に `"values": { "size": 1.5, "splash": 1 }` を足す

<!-- 確かめた版 1-3f6f28 -->
