# 顔に掛けたり外したりできる、透明なレンズの眼鏡

茶色い縁の丸みのある眼鏡。透明なレンズは、掛けると目が透けて見える。幅は約14 cmの、実物くらいの大きさ。
人が目の位置に掛け、外して手に持つ。面の平らな簡素な絵柄で、今の時代の眼鏡に見える。

- 使える所: JSON の台本
- 別名: 眼鏡、めがね、メガネ、老眼鏡、丸眼鏡、丸縁、黒縁めがね、伊達めがね、視力矯正の道具、glasses、spectacles、eyeglasses
- 向く: 字が読めない人が眼鏡を掛けて読めるようになる場面、掛けていた眼鏡を外して相手に見せる場面
- 向かない: レンズごしに見た景色を映す場面（無い）、途中で外さない眼鏡（人の見た目の眼鏡でよい）
- 置き方: `stages/room`（机を無しにする）の `floor-middle` に掛ける人、`floor-middle-beside` に相手。眼鏡の始まる所を人にすると掛けて始まる
- 撮り方: 掛けているのは全身の寄りでも分かる。形の違いは顔の寄り（顔だけ）で見分ける。床に置くと寄っても小さい
- 時間: 掛けるのは約5秒、外すのは約5秒。動く間は手と腕が顔の前を覆う
- 近い物: `props/sunglasses` は、初めから黒いレンズと黒い角ばった縁の物

| 値 `shape` | 姿 |
| --- | --- |
| `round` | まん丸 |
| `boston` | 上が平らで、下がすぼまって丸い形 |
| `square` | 角の丸い四角 |
| `wayfarer` | 上の外側が張った角ばった形 |
| `catEye` | 上の外側が少し上がった丸い形 |
| `aviator` | 下の外側が垂れた形 |

縁の値: `rim` は `half` が下の縁だけ細く（寄っても `full` との差は小さい）、`rimless` はつるとつなぎだけでレンズがほぼ見えない。
色と橋の値: `frame` を `gold` にすると金色の縁、`bridge` を `double` にすると上に横の桟が1本増える。

掛けていた眼鏡を外して見せ、また掛ける台本。

```json
{ "format": 2, "title": "めがねを外して見せる", "seed": 1,
  "stages": {"here": {"name": "部屋", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "文子", "person": {"seed": 7, "sex": 0, "age": 40, "costume": "today.everyday"}},
    {"id": "ben", "name": "健", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "glasses", "name": "めがね", "prop": "glasses"}],
  "scenes": [{ "id": "s1", "title": "めがねを外して見せる", "stage": "here", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle", "ben": "floor-middle-beside", "glasses": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "close"}, {"id": "e2", "do": "say", "who": "ben", "text": "めがねを替えましたか。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "glasses", "how": "take-off"}, {"id": "e5", "do": "say", "who": "ann", "text": "ええ、見てください。"}] },
      { "id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ben", "size": "chest"}, {"id": "e7", "do": "say", "who": "ben", "text": "丸い縁ですね。"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e9", "do": "use", "who": "ann", "what": "glasses", "how": "put-on"}, {"id": "e10", "do": "say", "who": "ann", "text": "これで字が読めます。"}] },
      { "id": "b5", "events": [{"id": "e11", "do": "shot", "on": "ann", "size": "close"}, {"id": "e12", "do": "wait", "long": "short"}] }] }] }
```

- 金縁の角ばった形にする: `glasses` に `"values": { "shape": "square", "frame": "gold" }` を足し、「丸い縁」の台詞を「角ばった金の縁ですね。」に替える

<!-- 確かめた版 2-07d71b -->
