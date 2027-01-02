# 身の回りの小物（鍵・財布・はさみ・リモコン・電卓など）

いまの時代の、手やポケットに持つ小さな道具を一つ。値 `kind` で選び、初めは輪の付いた鍵。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 小物、持ち物、鍵、かぎ、キー、財布、さいふ、名刺入れ、定期入れ、パスケース、ヘアブラシ、ブラシ、はさみ、ハサミ、鋏、リモコン、目覚まし時計、計算機、ろうそく、ロウソク、キャンドル、key、wallet、scissors、remote control、candle
- 向く: 懐から鍵や財布を出して机に置き、相手が拾ってしまう場面。忘れ物や落とし物を机の上で大きく見せる場面
- 向かない: 解錠する、切る、髪をとかす、操作する、音が鳴る場面。持つ、見せる、渡す、置くだけ
- 向かない: 火の灯るろうそくは `props/handcandle`、打って足し算を頼む大きな電卓は `props/calculator`
- 置き方: `stages/room` で持つ人は `behind-table`、置く所は `table-middle`。懐から出すなら初めからしまっておく
- 撮り方: 手の中では指にほとんど隠れる。机に置いて、物を高く（`high`）接写すると形が出る
- 注意: 目覚まし時計とろうそくは、ポケットにしまえない
- 近い物: 指にはめる指輪は `props/ring`、紙の手紙は `props/letter`、電話は `props/phone`

| `kind` | 姿 |
| --- | --- |
| `key`（初め） | 鍵（かぎ）。銀色の小さな鍵。寄っても小さく映る |
| `wallet` | 財布。二つ折りの茶色い革 |
| `card-case` | 名刺入れ、定期入れ（パスケース）。薄く平らな茶色の革 |
| `hair-brush` | ヘアブラシ。茶色の柄に黒い毛 |
| `scissors` | はさみ。青い指穴と銀の刃で、刃は開いている |
| `remote-control` | リモコン。黒く細長く、ボタンが並ぶ |
| `alarm-clock` | 目覚まし時計。青灰色の丸い時計で、白い文字盤 |
| `calculator` | 電卓。白い本体に黒いキーと表示窓 |
| `candle` | ろうそく。火のついていない太く短いろうそく |

懐から鍵を出して机に置き、相手が拾ってしまう台本。このまま動く。

```json
{ "format": 2, "title": "鍵を預ける", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "today.everyday"}}],
  "props": [{"id": "key", "name": "鍵", "prop": "small-thing"}],
  "scenes": [{ "id": "s1", "title": "鍵を預ける", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "ben": "behind-table-beside", "key": "ann"}, "are": {"key": "kept"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "use", "who": "ann", "what": "key", "how": "take-out"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e4", "do": "putDown", "who": "ann", "what": "key", "at": "table-middle"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "key", "size": "close", "height": "high"}, {"id": "e6", "do": "say", "who": "ann", "text": "これが家の鍵です。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ben", "size": "knees"}, {"id": "e8", "do": "pickUp", "who": "ben", "what": "key"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "ben", "size": "knees"}, {"id": "e10", "do": "use", "who": "ben", "what": "key", "how": "put-away"}]} ] }] }
```

<!-- 確かめた版 1-6db25c -->
