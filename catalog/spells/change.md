# 人を光で包んで別の物に変える魔法

桃色か金色の光の粒と帯が飛び、相手を大きな光の繭で丸ごと隠す。小さくまとまって開くと、指定した小道具が足元に残る。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 変身、変化の術、へんげ、化ける、姿を変える、魔法にかける、呪い、まじない、メタモルフォーゼ、transform、shapeshift、polymorph、magic
- 向く: 神や魔法使いが娘を櫛に変える話の場面。魔法使いが相手を小物に変える
- 向かない: 人が別の人や衣装に入れ替わる画（行き先は小道具だけ）。代わりは無い
- 置き方: 放つ人と相手を離して向かい合わせる。例は `stages/old-house` の上がり口と、かまどの前
- 時間: 約1秒ためる。3 m 先の相手には2.0秒で届き、4.7秒で消え終わる
- 撮り方: 二人を入れた全身で繭が見える。変わった後の小さな物は、その物だけに接写する
- 注意: 変える先の小道具を書かなければ、相手は元の姿のまま
- 値: `size` は0.6〜1.5で大きさ。`tone` は `rose` が桃色、`gold` が金色
- 近い物: `spells/dark` は黒い玉と影の帯で、姿は変わらない。`spells/light` は上からの光の柱で祝う

スサノオがクシナダを櫛に変える台本。このまま動く。

```json
{ "format": 2, "title": "変身", "seed": 1,
  "cast": [
    {"id": "susanoo", "name": "スサノオ", "person": {"seed": 4020, "sex": 1, "age": 28, "costume": "oldJapan.samurai"}},
    {"id": "kushinada", "name": "クシナダ", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "oldJapan.farmer"}}
  ],
  "props": [{"id": "comb", "name": "櫛", "prop": "comb"}],
  "scenes": [
    { "id": "s1", "title": "変身", "stage": "old-house", "time": "morning", "seen": "as-film", "begins": {"at": {"susanoo": "step", "kushinada": "stove"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "susanoo", "with": "kushinada", "size": "whole"},
          {"id": "e2", "do": "cast", "who": "susanoo", "how": "change", "on": "kushinada", "into": "comb"}
        ] },
        { "id": "b2", "events": [
          {"id": "e3", "do": "shot", "on": "comb", "size": "close"},
          {"id": "e4", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 金色の光にする: `e2` に `"values": { "tone": "gold" }` を足す

<!-- 確かめた版 1-9a5108 -->
