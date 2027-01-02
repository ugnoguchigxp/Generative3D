# 壁に掛ける布と紙（のれん、掛け軸、貼り紙、品書きの短冊、横断幕）

字の書いてある布か紙が、部屋の壁に掛かる。初めは、紺の布に白い字の、切れ込みのあるのれん。屋外では二本の柱の間に張る。
面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 暖簾、のれん、掛軸、掛け軸、床の間の書、貼り紙、張り紙、はり紙、ポスター、短冊、お品書き、品書き、メニュー、値札、お知らせ、横断幕、垂れ幕、のぼり、旗、幟、noren、scroll、poster、banner、menu
- 向く: うどん屋、居酒屋、銭湯、宿、道場、学園祭など、字で場所が分かる所
- 向かない: 手で書いて見せる黒板や白板は `props/board`。手に持つ紙の巻物は `props/scroll`
- 置き方: 奥の壁に掛かるのが初め。左や右と言えば横の壁、棚の奥と言えば棚の上の壁。部屋の部品が下にあってもよい。屋外では自分の柱で地面に立つ
- 撮り方: 引きの絵で読めるのは、二〜五文字の大きな字。短冊は、一行が一枚になる
- 注意: 壁に空いた所が無いと、のれんと横断幕は窓の前に、ほかは別の壁に掛かる
- 近い物: 絵や時計は `props/wallthing`、窓のカーテンは `props/curtain`

| 値 `kind` | 姿 |
| --- | --- |
| `noren`（初め） | 切れ込みのある短い布。字の数が二〜五なら、一枚に一字ずつ |
| `scroll` | 上下に軸の付いた、縦書きの掛け軸 |
| `poster` | 一枚の紙 |
| `strips` | 一行ごとに一枚の、縦書きの短冊 |
| `banner` | 横に長い布 |

`words` は字（改行で行を分ける）、`colour` は布の色、`wide` と `long` は大きさ、`hangs` は壁か柱。

うどん屋の壁に、のれんと品書きが掛かる台本。このまま動く。

```json
{ "format": 2, "title": "うどん屋", "seed": 1,
  "stages": {"place": {"name": "うどん屋", "like": "room", "values": {"style": "japanese"}, "set": {"laid": 2, "things": [
        {"id": "noren", "prop": "hanging", "values": {"words": "うどん"}, "at": {"in": "back"}},
        {"id": "menu", "prop": "hanging", "values": {"kind": "strips", "words": "きつね\\n月見\\n天ぷら"}, "at": {"in": "right"}},
        {"id": "counter", "prop": "table", "values": {"stands": "box", "wide": 1.8}, "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "うどん屋", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "いらっしゃい。何にしますか。"}]}]}] }
```

<!-- 確かめた版 1-9e5707 -->
