# 形と材料を選べる机（食卓・事務机・座卓・丸テーブル）

木の天板に4本の脚が付いた机。値で天板の形と脚の作りを選べ、掛け布も掛けられる。
初めの姿は幅1.2 m、奥行き0.7 m、高さ0.72 mの食卓。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 机、テーブル、食卓、事務机、書斎の机、会議の机、文机、座卓、丸テーブル、台、作業台、家具、table、desk、dining table
- 向く: 机の上に置かれた手紙を見つけて手に取る場面、白い掛け布を床まで垂らした台を部屋に据える場面
- 向かない: 1つの立ち位置に置いた机について座る場面（座る所が無い。`stages/room` の備え付けの机と丸椅子を使うか、[部屋を組み立てて](../../docs/play.md#部屋を組み立てる)椅子を寄せる）。本や皿の並ぶ食事は `props/feast`
- 置き方: 始めから置いて動かせない。同じ立ち位置に物を1つ載せられる。`stages/room` では備え付けの机を無しにし、`behind-table` に人と置く
- 撮り方: 二人の全身の寄りで天板の上の物と人の顔が入る。天板の接写は木目だけになる
- 注意: 載せる物の置き場所は、机ではなく机を置いた立ち位置にする。組み立てた部屋では「机の id と `-top`」
- 注意: 白い掛け布の上の手紙は、布の色に紛れて見分けにくい
- 近い物: 黒板のように立てて見せる板は `props/board`。腰かけるための長い台は `props/settle`

| 値 | 姿 |
| --- | --- |
| `top`: `square`（初め）、`rounded`、`round` | 四角、角丸、丸（横長なら長円） |
| `top`: `capsule`、`octagon`、`half`、`slab` | 両端が丸い、八角、半円、耳付きの一枚板 |
| `stands`: `turned`（初め）、`posts`、`splayed` | 丸い脚、四角い脚、開いた脚 |
| `stands`: `pedestal`、`crossed` | 1本脚（長いと2本）、X形 |
| `stands`: `panels`、`runners`、`box` | 両端の板、細い枠、箱 |
| `trim`: `eased`（初め）、`thin`、`bullnose`、`moulded`、`banded` | 天板の縁の形。引いた寄りでは見分けにくい |
| `below`: `shelf`、`drawers` | 天板の下に棚板、引き出し |
| `cloth`: `none`（初め）、`runner`、`short`、`full` | 掛け布なし、中央の細い布、短い布、床まで |

`stuff`（天板の材料）、`base`、`wood`、`fabric` は色と材料だけの値。

机の上の手紙を手に取って読む台本。このまま動く。

```json
{ "format": 2, "title": "机の上の手紙", "seed": 1,
  "stages": {"heya": {"name": "書斎", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "desk", "name": "机", "prop": "table"},
    {"id": "note", "name": "手紙", "prop": "letter"}],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "desk": "behind-table", "note": "behind-table", "ben": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "look", "who": "ann", "at": "note"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "desk", "size": "knees"}, {"id": "e4", "do": "pickUp", "who": "ann", "what": "note"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e6", "do": "look", "who": "ann", "at": "ben"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e8", "do": "say", "who": "ann", "text": "机の上に、手紙が置いてありました。"}]}] }] }
```

- 白い布の台にする: `desk` に `"values": { "cloth": "full", "fabric": "cotton" }` を足す

<!-- 確かめた版 1-f06318 -->
