# 手に持てる額入りの肖像画（絵姿）

顔が描けるほどの小さな縦長の額。金色の額に赤い石の飾りがあり、長い金髪の若い女の人の絵が入っている。裏は茶色い板で、支えの棒が一本ある。高さは0.29 mで、下の縁で立つ。

- 使える所: JSON の台本
- 別名: 絵姿、肖像、似顔絵、姿絵、絵、額、額縁、小さな絵、写真立て、お見合いの絵、貴婦人の絵、道化の絵、portrait、painting、picture frame、miniature
- 向く: 人が机の上の絵姿を手に取り、相手に見せる場面
- 向かない: 蓋を開けると顔が現れるペンダントの絵（開く動きは無い）
- 置き方: `stages/room` の机の上 `table-middle` に置き、手に取る人は `behind-table`
- 撮り方: 手に持った絵姿は、人を狙う膝までの寄りで入る。胸までの寄りでは下が切れる
- 近い物: 四人の写真を貼った机に立てる額は `props/photoboard`

| 値 `shows` | 見た目 |
| --- | --- |
| `lady` | 金色の額の、若い女の人 |
| `fool` | 釘で留めた白木の額の、舌を出して片目をつぶる道化 |

侍女が机の上の絵姿を手に取って見せる台本。このまま動く。

```json
{ "format": 2, "title": "絵姿を見せる", "seed": 1,
  "stages": {"r": {"name": "書斎", "like": "room", "values": {"style": "medieval"}}},
  "cast": [{"id": "ann", "name": "侍女", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "medieval.noblewoman"}}],
  "props": [{"id": "pic", "name": "絵姿", "prop": "portrait"}],
  "scenes": [{ "id": "s1", "title": "絵姿を見せる", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "pic": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "pickUp", "who": "ann", "what": "pic"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "これが、お嬢様の絵姿でございます。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e6", "do": "wait", "long": "long"}]}] }] }
```

- 道化の絵にする: `pic` の `values` を `{ "shows": "fool" }` にする

<!-- 確かめた版 2-d2067a -->
