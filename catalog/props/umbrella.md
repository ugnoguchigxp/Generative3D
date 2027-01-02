# 手に持つ傘（洋傘・和傘・ビニール傘、開いた形とたたんだ形）

8本の骨に紺色の布を張った、曲がった持ち手の洋傘。開いた形で体の前に立てて持ち、布が頭の上に来る。
値で紙の和傘、透けるビニール傘、たたんだ傘になる。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 傘、かさ、雨傘、洋傘、こうもり傘、和傘、番傘、蛇の目傘、唐傘、ビニール傘、日傘、雨具、umbrella、parasol
- 向く: 雨の日に、人が傘をさして歩いて来て、相手に傘を手わたす場面
- 向かない: 演じている間に傘を開く、閉じる場面（開き具合は初めに決めたまま）。庭や浜に立てる大きな日よけ
- 置き方: 人に持たせる。床に置くと、持ち手を下にしてまっすぐ立つ
- 値: `open` は開き具合（1で開く、0でたたむ）。`wide` は差し渡し（0.6〜1.2 m）、`long` は長さ（1〜1.15 m）
- 雨: 天気を雨にしても、雨の筋は傘の下にも見える
- 撮り方: 相手と2人の全身の寄りなら、傘の先まで入る。1人の全身の寄りは傘の上が切れる
- 注意: たたんだ傘は体の前に立てて持つので、正面から撮ると顔にかかる
- 近い物: 作品（`works/`）の映像で、撮影中に開いたり閉じたりさせる傘は `film/umbrella`

| 値 | 姿 |
| --- | --- |
| 標準 | 紺色の布の洋傘。曲がった木の持ち手 |
| `stuff` を `film` | 向こうが透けるビニール傘 |
| `kind` と `stuff` を `paper` と `clay-red`、`stick` と `grip` を `bamboo`、`ribs` 40、`dome` 0、`handle` を `straight` | 赤茶の和傘。`pattern` を `ring` にすると蛇の目 |
| `open` を0 | 布を柄に巻いてたたんだ傘 |

雨の広場で、傘をさした人が相手に傘を手わたす台本。このまま動く。

```json
{ "format": 2, "title": "雨の日の傘", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 40, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "umbrella", "name": "傘", "prop": "umbrella"}],
  "scenes": [{ "id": "s1", "title": "雨の日の傘", "stage": "stone-square", "time": "day", "seen": "as-film", "weather": "rain",
    "begins": {"at": {"ann": "square", "ben": "meeting", "umbrella": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "say", "who": "ann", "text": "雨ですね。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e4", "do": "walk", "who": "ann", "to": "meeting-beside"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e6", "do": "give", "who": "ann", "what": "umbrella", "to": "ben"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ben", "with": "ann", "size": "whole"}, {"id": "e8", "do": "say", "who": "ben", "text": "ありがとう。"}] }] }] }
```

<!-- 確かめた版 1-32b51b -->
