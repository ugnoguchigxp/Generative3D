# 相手を巻く魔法のつむじ風

白い筋の渦がちりと木の葉を巻き込んで飛び、相手のまわりに立ちのぼって消える。渦は半透明で、中の人は透けて見える。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 風、つむじ風、旋風、竜巻、突風、風の魔法、かまいたち、木枯らし、空を飛ぶ術、風に乗る、wind、whirlwind、tornado、gust
- 向く: 魔法使いが相手に突風を放つ。雪の山道で旅人がつむじ風に包まれる
- 向かない: 人や物が吹き飛ぶ画（相手は立ったまま、その場にいる）。代わりは無い
- 置き方: 放つ人と相手を離して立たせる。放つ人がいなければ、相手の所に渦が立つ。例は雪の夕方の `stages/mountain-trail`
- 時間: 約1秒ためる。3 m 先の相手には1.4秒で当たり、3.3秒で消え終わる
- 撮り方: 二人を入れた全身で飛ぶ渦が見える。相手だけの全身を低い所から撮ると、渦が頭の上まで伸びる
- 値: `size` は0.6〜1.5で大きさ。`leaves` は0〜1で舞う木の葉の量
- 近い物: `spells/change` は桃色や金色の光の繭で人を隠す。白い筋と木の葉が回るのは、こちら

雪の山道で、ベンがひとりでに起こるつむじ風に包まれる台本。このまま動く。

```json
{ "format": 2, "title": "風", "seed": 1,
  "cast": [
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "風", "stage": "mountain-trail", "time": "evening", "weather": "snow", "seen": "as-film", "begins": {"at": {"ben": "trail-middle"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ben", "size": "whole", "height": "low"},
          {"id": "e2", "do": "cast", "how": "wind", "on": "ben"}
        ] },
        { "id": "b2", "events": [
          {"id": "e3", "do": "shot", "on": "ben", "size": "knees"},
          {"id": "e4", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 大きく、木の葉を多くする: `e2` に `"values": { "size": 1.5, "leaves": 1 }` を足す

<!-- 確かめた版 1-5cc4e3 -->
