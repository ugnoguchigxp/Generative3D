# 車の運転席とハンドル（助手席・飛行機の操縦桿も）

紺の張り地の座席と頭当て、黒い台座の運転席。空席の間は、ハンドルは横の柱の腕に付いて脇にある。
座って運転する間は、手前へ引き寄せて左右に回す。車体や窓は無い。現代の車の座席を簡素にした絵柄。

- 使える所: JSON の台本
- 別名: 運転席、運転手の席、ドライブ、タクシーの席、ハンドル、座席、車の椅子、バスの運転席、助手席、操縦桿、パイロットの席、driver seat、steering wheel、cockpit seat
- 向く: 運転手がハンドルを握りながら、隣の助手席の人と道を相談する車の場面（運転席とハンドル無しの席を1つずつ）
- 向かない: 車の外観や流れる景色を映す場面（動くのは人とハンドルだけ）。ヤギの引く車に二人で乗るのは `props/goatcart`
- 置き方: 始めから置いて動かせない。`stages/room` では運転席を `behind-table`、助手席を `behind-table-beside` に置く（机は無し）
- 撮り方: 運転手を胸までの寄りで撮ると二人の顔が入る。助手が話すときは顔の寄り（胸までの寄りは背中側になる）
- 時間: 運転は腰かけたまま、立つまで続く
- 注意: 値 `wheel` が `yoke` は飛行機の操縦桿で、車の場面には使わない
- 近い物: ハンドルの無いふつうの椅子は `props/chair`

| 値 `wheel` | 姿 |
| --- | --- |
| `car`（初め）、`bus` | 横の柱の腕の先の丸いハンドル。`bus` は平らに寝た大きめの輪 |
| `yoke` | 席の前の床の柱に付いた操縦桿 |
| `none` | ハンドル無し（助手席） |

`cover` は色だけの値。

運転する人と助手席の人が、道を相談する台本。このまま動く。

```json
{ "format": 2, "title": "運転しながら", "seed": 1,
  "stages": {"heya": {"name": "運転席", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "seat", "name": "運転席", "prop": "drivingseat"},
    {"id": "side", "name": "助手席", "prop": "drivingseat", "values": {"wheel": "none"}}],
  "scenes": [{ "id": "s1", "title": "運転席", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "seat": "behind-table", "ben": "behind-table-beside", "side": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "sit", "who": "ann", "on": "seat", "already": true}, {"id": "e3", "do": "sit", "who": "ben", "on": "side", "already": true}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ann", "with": "seat", "size": "whole"}, {"id": "e5", "do": "use", "who": "ann", "what": "seat", "how": "drive"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e7", "do": "say", "who": "ann", "text": "この道で、合っているかしら。"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "ben", "how": "face"}, {"id": "e9", "do": "say", "who": "ben", "text": "次の角を、右に曲がって。"}]}] }] }
```

- バスにする: `seat` の `values` に `{ "wheel": "bus" }` を足す

<!-- 確かめた版 1-108313 -->
