# イグアノドンの全身骨格（台に組んだ恐竜の骨）

低い茶色の板の上に、鉄の支柱で支えた簡素な恐竜の骨格が立つ。長い頭の骨、背骨、あばら、腰の骨、指があり、親指は茶色い大きなとげ。長さ約2.8 m、高さは約1.3〜1.9 m（`today` は大人の背丈ほど）。学者が時代ごとに考えた組み方を簡略にした模型。

- 使える所: JSON の台本
- 別名: 恐竜の骨、恐竜の骨格、骨格標本、全身骨格、復元模型、化石、恐竜、草食恐竜、古生物、博物館の展示、組み立てた骨、dinosaur skeleton、Iguanodon、fossil
- 向く: 博物館の案内の人が、骨格を指さして話す場面。値を替えて、昔と今の組み方の違いを見せる画
- 向かない: 恐竜が歩く場面。手に持って運ぶ場面（持てない）
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`、人は `floor-middle-beside`
- 撮り方: 骨格を狙った全身の寄りで横長の全形が入る。膝までの寄りでも全形が入る
- 近い物: `film/iguanodon/skeleton` は、作品の JSON で使う、歯や指まで作った骨格

値 `does` で組み方を選ぶ。

| `does` | 姿 |
| --- | --- |
| `today`（初め） | 背を水平にして、頭を前へ出す |
| `nose` | 鼻の上に角のように一本立て、手にはとげが無い、四つ足の古い組み方 |
| `kangaroo` | 尾を板に付けて体を起こし、カンガルーのように立つ |

案内の人が骨格の横で指さして話す台本。このまま動く。

```json
{ "format": 2, "title": "骨格を見せる", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [{"id": "guide", "name": "案内の人", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "today.office"}}],
  "props": [{"id": "it", "name": "骨格", "prop": "iguanodon", "values": {"does": "today"}}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"guide": "floor-middle-beside", "it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "guide", "size": "whole", "with": "it"},
      {"id": "e4", "do": "gesture", "who": "guide", "how": "point", "to": "it"},
      {"id": "e5", "do": "say", "who": "guide", "text": "掘り出した骨を、組み立てました。"}] },
    { "id": "b3", "events": [{"id": "e6", "do": "shot", "on": "it", "size": "knees"},
      {"id": "e7", "do": "wait", "long": "long"}] } ] }] }
```

- 鼻に角を付けた昔の組み方にする: `it` の `values` を `{ "does": "nose" }` にする

<!-- 確かめた版 2-0c2ff6 -->
