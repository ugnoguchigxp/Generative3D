# 包丁（台所で食べ物を切る刃物）

灰色の刃に木の柄が付いた包丁で、刃の根元に黒い口金がある。全長約31 cm。面の平らな簡素な絵柄。
片手で提げて持ち、同じ立ち位置の物に刃を当てて引く。切られる側の形は変わらない。

- 使える所: JSON の台本
- 別名: 台所の道具、包丁、ほうちょう、庖丁、ナイフ、刃物、調理道具、台所用品、キッチンナイフ、菜切り、切る道具、knife、kitchen knife
- 向く: 台所の料理でパンに包丁を当てて切る（cut）場面、机に置いた包丁を手に取る場面
- 向かない: 切った物が二つに分かれる画（切っても相手はそのまま）。刃物を振って戦う場面は `props/blade`
- 置き方: `stages/room` の机（値 table を wood）。切る物と人は `behind-table`、置いた包丁は `table-middle`
- 撮り方: 切る手元は、切られる物を狙った上からの接写。刃と手と物がそろって映る。人の顔は膝までの寄りで見える
- 撮り方: 置いた包丁は接写で刃と柄が分かる。全身や引きでは細い線になる
- 時間: 刃を当てて引き、手を戻すまで約6秒。終わっても包丁は手に残る
- 注意: 手に提げている間は灰色の刃が小さく、机の後ろに立つと机の陰に入ることがある

| 値 `blade` | 姿 |
| --- | --- |
| `broad`（初め） | 幅の広い刃（約6 cm） |
| `narrow` | 幅が半分ほどの細い刃 |

`long` は全長（0.2〜0.42 m）。`wood` は柄の木の色だけ。

机の包丁を取ってパンを切る台本。このまま動く。

```json
{ "format": 2, "title": "パンを切る", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "wood"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "knife", "name": "包丁", "prop": "knife"},
    {"id": "bread", "name": "パン", "prop": "bread"}],
  "scenes": [{ "id": "s1", "title": "パンを切る", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "bread": "behind-table", "knife": "table-middle", "ben": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e2", "do": "say", "who": "ben", "text": "パンを切ってくれる。"}, {"id": "e3", "do": "pickUp", "who": "ann", "what": "knife"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "bread", "size": "close", "height": "high"}, {"id": "e5", "do": "use", "who": "ann", "what": "knife", "how": "cut", "on": "bread"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e7", "do": "say", "who": "ann", "text": "はい、切れました。"}]} ] }] }
```

<!-- 確かめた版 1-4fa1a7 -->
