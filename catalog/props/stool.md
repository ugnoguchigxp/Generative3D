# 背もたれの無い腰掛け（木のスツール・床几）

木の座面に4本の脚と貫が付いた、背もたれの無い一人用の腰掛け。丸い座面の中央はくぼんで少し暗い。
人は両手で胸の下に抱えて運び、下ろして腰かける。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 床几、しょうぎ、陣中の腰掛け、折り畳み椅子、腰掛け、腰かけ、丸椅子、丸いす、スツール、踏み台のような椅子、持ち運ぶ椅子、座るための台、いす、家具、仕事場の椅子、stool、wooden stool、seat
- 向く: 仕事場や台所で、人が腰掛けを運んできて、窓ぎわに下ろして腰かける場面。二人が隣り合わせに腰かける場面（2つ置く）
- 向かない: 背にもたれて座る場面は `props/chair`。屋外の備え付けのベンチは舞台 `stages/station-platform` などにある
- 置き方: `stages/room` では `by-the-window` に下ろすと、腰かけた人の顔が見える。二人は `behind-table` と `behind-table-beside` に1つずつ置く（机は無し）
- 撮り方: 腰かけると裾に隠れて、座面は見えにくい。腰掛けは、下ろした直後に二人の全身で見せる。一つだけなら胸までの寄りで全体が入る
- 時間: 拾い上げるのに約4秒、下ろすのに約3秒、腰かけるのに約2秒
- 注意: 座る人は、下ろした立ち位置から座る。ほかの立ち位置の人は、そこへ歩いてから座る
- 近い物: 二人分の幅があって動かせない長い腰掛けは `props/settle`

| 値 | 姿 |
| --- | --- |
| `seat`: `round`（初めの値）、`square` | 丸い座面、角の丸い四角の座面 |
| `seat`: `shogi` | 陣中で武将が腰掛ける床几（しょうぎ）。交差した木の脚に青い布を張った四角い座面。脚の本数は固定で、折り畳む動きは無い |
| `legs`: `four`（初めの値）、`three` | 脚が4本、3本 |

色だけの値: `wood`。`wood` の初めの値は `beech` で、ほかに `oak`、`walnut`。

人が腰掛けを運んできて、窓ぎわで腰かけて話す台本。このまま動く。

```json
{ "format": 2, "title": "腰かけを持ってくる", "seed": 1,
  "stages": {"heya": {"name": "仕事場", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "stool", "name": "腰掛け", "prop": "stool"}],
  "scenes": [{ "id": "s1", "title": "仕事場", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "inside-door", "stool": "inside-door", "ben": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "stool", "size": "whole"}, {"id": "e2", "do": "pickUp", "who": "ann", "what": "stool"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e4", "do": "walk", "who": "ann", "to": "by-the-window"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "stool"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e8", "do": "sit", "who": "ann", "on": "stool"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e10", "do": "say", "who": "ann", "text": "ここで少し、話を聞かせて。"}]}] }] }
```

- 四角い座面にする: `stool` に `"values": { "seat": "square" }` を足す

<!-- 確かめた版 2-e4f25c -->
