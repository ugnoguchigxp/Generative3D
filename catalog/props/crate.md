# 両手で運ぶ荷箱（木箱・段ボール箱・すのこ箱・樹脂のコンテナ）

蓋の閉じた四角い箱を、人が両手で体の前に抱えて運ぶ。
初めは明るい色の板を張った木箱で、幅42 cm、高さ30 cm、奥行き32 cm。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 荷箱、木箱、荷物、積み荷、輸送箱、梱包箱、段ボール箱、ダンボール、すのこ箱、コンテナ、通い箱、引っ越しの箱、crate、cargo box、carton
- 向く: 引っ越しや倉庫で、人が荷物の箱を抱えて運び込み、床に下ろす場面
- 向かない: 蓋を開けて中の物を出す場面は `props/chest`
- 置き方: 人に持たせるか、床に置く。倉庫なら `stages/room` の `style` を `warehouse` にし、机を無しにする
- 値: `kind` で荷の作りを選ぶ。`wide`（0.6 mまで）・`deep`（0.45 mまで）・`high`（0.45 mまで）で大きさを変える
- 近い物: 盆やバケツなど、ほかの両手で持つ物は `props/armful`

| 値 `kind` | 姿 |
| --- | --- |
| `boards`（初め） | 板を張った明るい色の木箱 |
| `slats` | すき間の筋がある茶色のすのこ箱 |
| `carton` | 上にテープを貼った段ボール箱 |
| `plastic` | 縦の筋のある青い樹脂の箱 |

倉庫で、箱を抱えて運び込んで下ろす台本。このまま動く。

```json
{ "format": 2, "title": "荷物を運び込む", "seed": 1,
  "stages": {"store": {"name": "倉庫", "like": "room", "values": {"style": "warehouse", "table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "crate", "name": "荷箱", "prop": "crate", "values": {"kind": "boards"}}],
  "scenes": [{ "id": "s1", "title": "荷物を運び込む", "stage": "store", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "inside-door", "crate": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "how": "follow"}, {"id": "e2", "do": "walk", "who": "ann", "to": "floor-middle"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e4", "do": "putDown", "who": "ann", "what": "crate"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "crate", "size": "whole", "with": "ann"}, {"id": "e6", "do": "say", "who": "ann", "text": "これで最後の箱です。"}] }] }] }
```

<!-- 確かめた版 1-ae987b -->
