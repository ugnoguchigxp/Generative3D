# 地面から岩が突き出る土の魔法

放つ人の側から小さな石が順に地面から突き出て相手へ進み、足元で大きな角ばった岩の山になって囲む。岩はやがて消える。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 土の魔法、岩の魔法、地の魔法、大地の呪文、岩石、石つぶて、岩の壁、地割れ、足止め、地面から岩、earth magic、rock、stone
- 向く: 魔法使いが相手の足元に岩を突き立てて足止めし、相手がのけぞる。山道で大地が荒れる
- 向かない: ずっと残る岩や石垣（しばらくすると消える）。置いたままの石は `props/fieldstone`
- 置き方: 放つ人と相手を離して立たせる。例は `stages/log-yard` を村に仕立てた平らな庭
- 時間: 約1秒ためる。3 m 先の相手には1.4秒で当たり、3.6秒で消え終わる
- 撮り方: 二人を入れた全身で、進む石の列と相手の足元の岩が見える。当たった相手は画面の端に寄り、脚が岩に隠れる
- 値: `size` は0.6〜1.5で大きさ。`stone` は色で、`basalt` は青黒い灰色、`granite` は明るい灰色、`sandstone` は茶色。土ぼこりの間は岩の向こうが薄く見える
- 近い物: `spells/ice` は槍が飛んで足元に青白い結晶が生える。角ばった岩を地面に走らせるのは、こちら

師匠が弟子の足元に岩を突き出し、弟子がのけぞる台本。このまま動く。

```json
{ "format": 2, "title": "土", "seed": 1,
  "stages": {"yard": {"name": "神々の村", "like": "log-yard", "values": {"snow": 0.2, "centre": "none", "houses": "sides", "trees": "none", "benches": 0, "beyond": "mountains"}}},
  "cast": [
    {"id": "master", "name": "師匠", "person": {"seed": 8, "sex": 1, "age": 60, "costume": "medieval.wizard"}},
    {"id": "pupil", "name": "弟子", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "土", "stage": "yard", "time": "day", "seen": "as-film", "begins": {"at": {"master": "left", "pupil": "right"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "master", "with": "pupil", "size": "whole"},
          {"id": "e2", "do": "cast", "who": "master", "how": "earth", "on": "pupil"},
          {"id": "e3", "do": "startle", "who": "pupil", "how": "back"}
        ] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "pupil", "size": "whole"},
          {"id": "e5", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 大きな砂岩にする: `e2` に `"values": { "size": 1.5, "stone": "sandstone" }` を足す

<!-- 確かめた版 1-ec709e -->
