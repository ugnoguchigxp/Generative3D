# 油絵の筆（画家の絵筆）

深緑の長い柄に銀色の口金と短い穂が付いた油彩筆で、穂先に青い絵の具が付く。全長約28 cm、軸は指より細い。
片手で持ち、紙に向かって動かす。懐から出し入れもできる。描いた跡は残らない。

- 使える所: JSON の台本
- 別名: アトリエの道具、筆、絵筆、画筆、油彩筆、ふで、ブラシ、絵画の道具、画材、絵の道具、画家の道具、平筆、丸筆、paintbrush、brush、art tool
- 向く: アトリエの画家が、机の紙に絵を描く（painting）ように筆を動かす場面、机に置いた絵筆を手に取る場面
- 向かない: 絵や色が紙に現れる画（出来上がった絵は `props/portrait`）。立てた板に向かうと腰を曲げた姿勢になり、画布に描く絵に見えにくい
- 置き方: `stages/room` の机（値 table を wood）で、人と紙は `behind-table`。紙は `props/letter` の値 `says` を nothing にして白紙にする
- 撮り方: 手元は紙を狙った上からの接写。穂先の色と口金は、筆を狙った接写で分かる。全身や膝まででは細い棒に見える
- 撮り方: 描く間に人を狙って胸まで寄ると、髪で顔も手元も見えない。膝までにする
- 注意: 絵の具のパレットと一緒には持てない（片手の物でも、1人が持てるのは1つ）
- 近い物: 絵の具を載せる板は `props/palette`。墨の筆や書き物の道具は `props/pen`

| 値 `kind` | 穂の形（上からの接写で分かる） |
| --- | --- |
| `flat`、`filbert`（初め）、`bright` | 平たい穂。先が角ばる、丸い、短い |
| `round` | 細くとがる |
| `fan` | 扇の形に広がる |

`paint` は穂先の絵の具、`shaft` は柄、`metal` は口金、`hair` は穂の地の色で、どれも色だけ。

相手に聞かれて、机の白紙に筆を走らせる台本。このまま動く。

```json
{ "format": 2, "title": "筆で描く", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "wood"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "brush", "name": "絵筆", "prop": "paintbrush"},
    {"id": "paper", "name": "画用紙", "prop": "letter", "values": {"says": "nothing"}}],
  "scenes": [{ "id": "s1", "title": "筆で描く", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "paper": "behind-table", "brush": "ann", "ben": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e2", "do": "say", "who": "ben", "text": "何を描くの。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "paper", "size": "close", "height": "high"}, {"id": "e4", "do": "use", "who": "ann", "what": "brush", "how": "write", "on": "paper"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e6", "do": "say", "who": "ann", "text": "この町の、朝の空を。"}]} ] }] }
```

<!-- 確かめた版 1-9f42e0 -->
