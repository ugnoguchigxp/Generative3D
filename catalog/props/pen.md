# 書く道具（万年筆・鉛筆・毛筆・羽根ペン・棒きれ）

初めは濃い青緑の軸に金の輪とペン先の付いた万年筆で、長さ約17 cm。値で鉛筆、毛筆、羽根ペン、木の棒に替わる。
片手で持ち、紙や地面に向かって動かす。懐から出し入れもできる。書いた跡は残らない。

- 使える所: JSON の台本
- 別名: 書斎の道具、学校の文具、メモの道具、ペン、万年筆、鉛筆、えんぴつ、筆、毛筆、羽ペン、羽根ペン、筆記具、文房具、棒切れ、pen、pencil、quill、writing tool
- 向く: 机で手紙や日記を書く、署名する（sign）場面、学者が羽根ペンでノートに書きとめる場面、しゃがんで棒で地面に描く場面
- 向かない: 書いた字や図が現れる画（紙に字を出しておくのは `props/letter`）。油絵の筆は `props/paintbrush`
- 置き方: `stages/room` の机（値 table を wood）で、人と紙は `behind-table`。紙は持たせず机に置く。地面に書くときは紙を指定しない
- 撮り方: 書く手元は紙を狙った上からの接写。ペン先まで分かる。人を狙った胸までの寄りは、髪で顔も手元も隠れる
- 撮り方: 地面に書くときは全身を横から。地面に書く間に棒や人を寄って狙うと、手元が画面から外れる
- 注意: 全身や膝までの寄りでは細い線になる。何を持っているかは、紙を狙う接写で先に見せる
- 時間: 書く動きは約8秒。地面では少し長い

| 値 `like` | 姿 |
| --- | --- |
| `pen`（初め） | 濃い青緑の万年筆 |
| `pencil` | 黄色の鉛筆 |
| `brush` | 茶色の軸に黒い穂の毛筆 |
| `quill` | 灰白色の羽根ペン |
| `stick` | 茶色の木の棒。`long` を 0.6 にすると長くなる |

机で手紙を書く台本。このまま動く。

```json
{ "format": 2, "title": "手紙を書く", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "wood"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "pen", "name": "ペン", "prop": "pen"},
    {"id": "paper", "name": "紙", "prop": "letter"}],
  "scenes": [{ "id": "s1", "title": "手紙を書く", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "paper": "behind-table", "pen": "ann", "ben": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e2", "do": "say", "who": "ben", "text": "手紙を書くの。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "paper", "size": "close", "height": "high"}, {"id": "e4", "do": "use", "who": "ann", "what": "pen", "how": "write", "on": "paper", "grip": "tripod"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e6", "do": "say", "who": "ann", "text": "はい。遠くの友だちに。"}]} ] }] }
```

- 羽根ペンにする: `pen` に `"values": { "like": "quill" }` を足す

<!-- 確かめた版 2-95ea4b -->
