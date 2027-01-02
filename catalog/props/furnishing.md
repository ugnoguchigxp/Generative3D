# 置いておく家具（姿見・本棚・観葉植物・踏み台・物干しなど）

いまの部屋に置く家具や道具を一つ。値 `kind` で選び、初めは木の枠に脚の付いた姿見（高さ約1.5 m）。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 家具、インテリア、姿見、鏡、全身鏡、フロアランプ、スタンド照明、観葉植物、鉢植え、本棚、ハンガーラック、コート掛け、物干し、物干し台、踏み台、おもちゃ箱、mirror、floor lamp、house plant、bookshelf、coat rack、drying rack、step stool、toy box
- 向く: 部屋の支度や模様替えで、家具を置いた所を見せ、そばの人が話す場面
- 向かない: 鏡に姿を映す、灯りをつける、本を取る、服を掛ける、踏み台に上る、箱に入れる場面。置くだけ
- 向かない: つく灯りは `stages/room` の灯り。花の育ちを比べるなら `props/twopots`
- 置き方: `stages/room` の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 全身の寄りで家具の全体が入る
- 注意: 本棚とハンガーラックは空。姿見の面は白く、何も映らない
- 近い物: 人が腰掛けられる物は `props/stool`

| `kind` | 姿 |
| --- | --- |
| `tall-mirror`（初め） | 姿見（全身鏡）。木の枠と脚の縦長の鏡 |
| `floor-lamp` | フロアランプ。黒い支柱に生成りの笠 |
| `potted-plant` | 観葉植物の鉢植え。白い鉢に緑の葉 |
| `bookshelf` | 本棚。空の棚板が並ぶ木の棚。高さ1.5 m |
| `coat-rail` | ハンガーラック。黒い脚の枠に木の棒。服は無い |
| `drying-rack` | 物干し台。二本の金属の竿で、幅2.3 m |
| `step-stool` | 踏み台。3段の木の段 |
| `toy-box` | おもちゃ箱。低い木の箱で、上は閉じて見える |

部屋に姿見を置き、そばの人が話す台本。このまま動く。

```json
{ "format": 2, "title": "姿見のある部屋", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "姿見", "prop": "furnishing"}],
  "scenes": [{ "id": "s1", "title": "姿見のある部屋", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "it": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e4", "do": "say", "who": "ann", "text": "姿見を置きました。"}]} ] }] }
```

<!-- 確かめた版 1-c2cb08 -->
