# 顔に掛けたり外したりできる、黒いサングラス

黒い太めの縁に、目がうっすら透ける暗いレンズをはめた角ばったサングラス。幅は約14 cmの、実物くらいの大きさ。
人が目の位置に掛け、外して手に持つ。面の平らな簡素な絵柄で、今の時代の物に見える。

- 使える所: JSON の台本
- 別名: サングラス、色眼鏡、黒眼鏡、日よけめがね、グラサン、遮光めがね、変装のめがね、目隠しの黒いめがね、sunglasses、shades
- 向く: 日ざしの下で掛けたり外したりする場面、黒眼鏡で目もとを隠して人に会う場面
- 向かない: 目をまったく見せない真っ黒なレンズ（目がうっすら透ける）、ゴーグルや面で顔を覆う場面
- 置き方: `stages/stone-square` の `square` に掛ける人、`square-beside` に相手。初めから掛けるには、始まる所を人にする
- 撮り方: 掛けているのは全身の寄りでも分かる。レンズの色と形は顔の寄り（顔だけ）で見分ける
- 時間: 掛けるのは約5秒、外すのは約5秒。動く間は手と腕が顔の前を覆う
- 近い物: `props/glasses` は、透明なレンズと茶色い丸みのある縁の眼鏡

| 値 `shape` | 姿 |
| --- | --- |
| `round` | まん丸の黒眼鏡 |
| `boston` | 上が平らで、下がすぼまって丸い形 |
| `square` | 角の丸い四角 |
| `wayfarer` | 上の外側が張った角ばった形（初めの値） |
| `catEye` | 上の外側が少し上がった丸い形 |
| `aviator` | 下の外側が垂れた形 |

色だけの値: `lens` は `green` が緑がかり、`amber` が黄褐色で、どちらも目がよく透ける。
枠の色の値: `frame` は `tortoise` が焦げ茶、`silver` が銀色、`gold`・`brass` が黄土色、`lacquer-red` が赤茶。

掛けていたサングラスを外し、まぶしくて掛け直す台本。

```json
{ "format": 2, "title": "サングラスを外す", "seed": 1,
  "cast": [{"id": "ann", "name": "文子", "person": {"seed": 7, "sex": 0, "age": 40, "costume": "today.everyday"}},
    {"id": "ben", "name": "健", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "shades", "name": "サングラス", "prop": "sunglasses"}],
  "scenes": [{ "id": "s1", "title": "サングラスを外す", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "square", "ben": "square-beside", "shades": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "close"}, {"id": "e2", "do": "say", "who": "ben", "text": "今日は日ざしが強いね。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "shades", "how": "take-off"}, {"id": "e5", "do": "say", "who": "ann", "text": "あら、ほんとう。まぶしい。"}] },
      { "id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ben", "size": "chest"}, {"id": "e7", "do": "say", "who": "ben", "text": "かけたほうがいいよ。"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e9", "do": "use", "who": "ann", "what": "shades", "how": "put-on"}, {"id": "e10", "do": "say", "who": "ann", "text": "そうするわ。"}] },
      { "id": "b5", "events": [{"id": "e11", "do": "shot", "on": "ann", "size": "close"}, {"id": "e12", "do": "wait", "long": "short"}] }] }] }
```

- 緑のレンズの丸い形にする: `shades` に `"values": { "shape": "round", "lens": "green" }` を足す

<!-- 確かめた版 2-94a1e7 -->
