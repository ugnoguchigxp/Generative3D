# 左腰に差す剣と吊るす太刀（鞘入り・空の鞘）

人が左の腰に差している剣。初めは反った刀で、黒い鞘が体の後ろへ斜め下に長く出て、前には紺の柄が少し出る。
長さは約95 cm。面の平らな簡素な絵柄で、日本の侍にも神話や昔話の剣士にも使える。抜くことも手に取ることもできない。

- 使える所: JSON の台本
- 別名: 佩刀、帯取、吊り太刀、鎌倉武士、腰の剣、帯刀、佩剣、腰の刀、鞘、刀の鞘、空の鞘、太刀、剣、侍の刀、武器、scabbard、sheath
- 向く: 旅の若侍が剣を腰に差したまま村人と話す場面、神話の剣士が剣を帯びて立つ場面、抜いた後の空の鞘を腰に残す場面
- 向かない: 鞘から抜く、手渡す、床に置いて拾う場面（手で寝かせて持つ刀は `props/sword`、抜き身は `props/blade`）
- 置き方: 舞台はどれでもよい。`stages/river-bank` なら人は `bank`、相手は `bank-beside`。剣の始まる所を、立ち位置でなく差す人にする
- 撮り方: 鞘の長さは全身の寄りで分かり、後ろからが一番よく見える。胸までの寄りや、剣そのものを狙った寄りは、剣がほとんど入らない
- 近い物: 右腰の箙は `props/ebira`。太刀と一緒に着けられる
- 注意: 差したまま地面に座るか倒れると、鞘の先が地面に入り、ほとんど見えなくなる

| 値 | 姿 |
| --- | --- |
| `blade`: `curved` | 反った刀。丸い鍔 |
| `blade`: `tachi` | 太刀（たち）。鎌倉武士が佩く反った刀。黒い鞘の二つの帯取で、刃を下にして左腰から吊るす |
| `blade`: `straight` | まっすぐな剣。横に張った鍔 |
| `holds`: `nothing` | 柄の無い空の鞘だけが残る |

色だけの値: `stuff` は `lacquer` がほぼ黒、`lacquer-red` が赤茶、`walnut` が茶。`metal` の `brass`・`gold` は柄の金具が黄土色。

剣を腰に差した若侍に、村の長が声をかける台本。

```json
{ "format": 2, "title": "剣を差した旅人", "seed": 1,
  "cast": [{"id": "susa", "name": "若侍", "person": {"seed": 4020, "sex": 1, "age": 28, "costume": "oldJapan.samurai"}},
    {"id": "old", "name": "村の長", "person": {"seed": 3, "sex": 1, "age": 60, "costume": "oldJapan.farmer"}}],
  "props": [{"id": "sword", "name": "腰の剣", "prop": "scabbard", "values": {"blade": "straight", "stuff": "walnut"}}],
  "scenes": [{ "id": "s1", "title": "剣を差した旅人", "stage": "river-bank", "time": "day", "seen": "as-film",
    "begins": {"at": {"susa": "bank", "old": "bank-beside", "sword": "susa"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "susa", "size": "whole", "with": "old"}, {"id": "e2", "do": "say", "who": "old", "text": "その腰の剣は、どちらで。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "susa", "size": "knees"}, {"id": "e4", "do": "say", "who": "susa", "text": "父から受け継いだ物です。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "old", "size": "chest"}, {"id": "e6", "do": "say", "who": "old", "text": "大事になされ。"}] }] }] }
```

- 抜いた後の空の鞘にする: `sword` の `values` に `"holds": "nothing"` を足す
- 黒い鞘の反った刀にする: `sword` の `values` を消す

<!-- 確かめた版 2-3540ef -->
