# イグアナのあご（小さな歯が並ぶ博物館の標本）

茶色い板の盆に、白っぽいあごの骨の一片が載り、先のとがった小さな歯が一列に並ぶ。幅約19 cm、高さ約5 cm の簡素な模型。大きな歯の化石と形を比べるための物。

- 使える所: JSON の台本
- 別名: あご、顎の骨、歯の並んだあご、下あご、爬虫類のあご、トカゲのあご、イグアナの骨、骨の標本、歯の標本、博物館の標本、比較標本、iguana jaw、jawbone、reptile jaw
- 向く: 学者が机の上のあごの標本を手に取り、小さな歯の並びを見せる場面。大きな歯の化石と比べる話
- 向かない: 生きたイグアナや、口を開けてかむ場面（動かない骨の標本）
- 置き方: `stages/room` の `table-middle`、人は `behind-table`
- 撮り方: 机の上では、後ろ側（back）からの高い接写で歯の列が大きく映る。手に持つと小さく指に挟まれるので、接写を入れる
- 近い物: `props/fossiltooth` は、台に立つ一本の大きな歯

学者が机の上のあごの標本を手に取って見せる台本。このまま動く。

```json
{ "format": 2, "title": "あごの小さな歯を見せる", "seed": 1,
  "stages": {"heya": {"name": "博物館の一室", "like": "room"}},
  "cast": [{"id": "man", "name": "学者", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "イグアナのあご", "prop": "iguanatooth"}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"man": "behind-table", "it": "table-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "close", "from": "back", "height": "high"},
      {"id": "e2", "do": "wait", "long": "long"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "knees"},
      {"id": "e4", "do": "pickUp", "who": "man", "what": "it"}] },
    { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "knees"},
      {"id": "e6", "do": "say", "who": "man", "text": "イグアナのあごです。小さな歯が、並んでいます。"}] },
    { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "it", "size": "close"},
      {"id": "e8", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-ca296f -->
