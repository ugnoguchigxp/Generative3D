# 手や空から走る魔法の雷（稲妻）

青白い稲妻が枝分かれしながら一度だけ走り、すぐ消える。手から放てば相手の胸へ横に走り、放つ人がいなければ空から相手の上へ落ちる。振っている槌は放電をまとう。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 雷、稲妻、いなずま、稲光、落雷、電撃、サンダー、雷の魔法、攻撃魔法、雷神、雷を呼ぶ、放電、感電、thunder、lightning、Thor
- 向く: 雷の神が槌を振って相手に雷を落とし、相手が倒れる。魔法使いが手から稲妻を放つ
- 向かない: 稲光が何度も続く嵐の画（一度光って消える）。代わりは無い
- 置き方: 放つ人と相手を離して立たせる。例は `stages/log-yard` を村に仕立てた庭で、槌を持つ人の向かいに相手を立たせる
- 時間: 約1秒ためる。3 m 先の相手には1.1秒で当たり、2.5秒で消え終わる。振っている槌は落ちる前から光り、落ちた後も少し放電する
- 撮り方: 手から放つ稲妻は二人の全身で収まる。空から落ちる稲妻は、上の端が画面の外へ伸びる
- 注意: 倒れる相手を長いすの立ち位置に置くと、検査が断る。後ろの空いた立ち位置に置く
- 値: `size` は0.6〜1.5で大きさ。`forks` は枝の数で、0は一本の稲妻、1は細い枝が何本も出る
- 近い物: `spells/light` は上から降る柔らかな光の柱で、祝いや癒やし。鋭い稲妻と放電を見せるのは、こちら

トールが槌を振り、空から落ちた雷でベンが倒れる台本。このまま動く。

```json
{ "format": 2, "title": "雷", "seed": 1,
  "stages": {"yard": {"name": "神々の村", "like": "log-yard", "values": {"snow": 0.2, "centre": "none", "houses": "sides", "trees": "none", "benches": 0, "beyond": "mountains"}}},
  "cast": [
    {"id": "thor", "name": "トール", "person": {"seed": 5, "sex": 1, "age": 35, "costume": "medieval.northman"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 40, "costume": "medieval.peasant"}}
  ],
  "props": [{"id": "hammer", "name": "槌", "prop": "hammer"}],
  "scenes": [
    { "id": "s1", "title": "雷", "stage": "yard", "time": "evening", "seen": "as-film", "begins": {"at": {"thor": "right", "hammer": "thor", "ben": "left"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "thor", "with": "ben", "size": "whole"},
          {"id": "e2", "do": "use", "who": "thor", "what": "hammer", "how": "swing"},
          {"id": "e3", "do": "cast", "how": "thunder", "on": "ben"},
          {"id": "e4", "do": "startle", "who": "ben", "how": "down"}
        ] },
        { "id": "b2", "events": [
          {"id": "e5", "do": "shot", "on": "thor", "size": "knees"},
          {"id": "e6", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

<!-- 確かめた版 1-4bedd1 -->
