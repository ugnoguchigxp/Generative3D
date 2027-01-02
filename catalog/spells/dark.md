# 黒い玉と影の帯で巻く闇の魔法

薄紫の縁のある黒い玉が飛び、相手の足元に黒い影がわいて、太い帯になって体を巻き上がる。まわりは少し暗くなり、やがて消える。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 闇の魔法、暗黒、黒魔術、影の術、呪い、呪縛、闇に包む、魔王、悪の魔法使い、黒い玉、影縛り、dark magic、shadow、curse、darkness
- 向く: 悪い魔法使いが相手を影で縛り、相手が困る。夜の広場の対決
- 向かない: 場面全体を暗いままにする画（影は4秒で消える）。暗いままにするのは照明の演出
- 置き方: 放つ人と相手を離して向かい合わせる。例は夜の `stages/stone-square`
- 時間: 約1秒ためる。3 m 先の相手には1.9秒で当たり、4.0秒で消え終わる
- 撮り方: 二人を入れた全身で玉と影が見える。影が巻く間は相手の姿がほとんど隠れ、夜は特に黒くつぶれる
- 値: `size` は0.6〜1.5で大きさ。`bands` は0〜1で影の帯の太さ。0でも帯は出る
- 近い物: `spells/change` は明るい繭で隠して姿を変える。黒い影で巻くのは、こちら

師匠が弟子を闇の帯で巻く台本。このまま動く。

```json
{ "format": 2, "title": "闇", "seed": 1,
  "cast": [
    {"id": "master", "name": "師匠", "person": {"seed": 8, "sex": 1, "age": 60, "costume": "medieval.wizard"}},
    {"id": "pupil", "name": "弟子", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "闇", "stage": "stone-square", "time": "night", "seen": "as-film", "begins": {"at": {"master": "square", "pupil": "tower"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "master", "with": "pupil", "size": "whole"},
          {"id": "e2", "do": "cast", "who": "master", "how": "dark", "on": "pupil"},
          {"id": "e3", "do": "feel", "who": "pupil", "mood": "troubled"}
        ] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "pupil", "size": "knees"},
          {"id": "e5", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 大きく、影の帯を太くする: `e2` に `"values": { "size": 1.4, "bands": 1 }` を足す

<!-- 確かめた版 1-d7544e -->
