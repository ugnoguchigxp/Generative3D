# 板にのったパンひとつ（一週間分のパン）

四角い木の板に、表に斜めの切れ目が入った、こんがり茶色の長丸いパンが一つのる。
幅34 cmで机の上の大きさ。貧しい家の食卓を見せる物で、少年ファラデーの「一週間でパン一つ」の話に使っている。

- 使える所: JSON の台本
- 別名: 丸パン、パンのかたまり、ひとかたまりのパン、食パン一斤、一週間分の食べ物、貧しい食卓、貧乏、食事、食べ物、ファラデー、loaf、bread
- 向く: 貧しい家の父が、机のパン一つを見て、今週の食べ物はこれだけだと話す場面
- 向かない: 持つ、切る、ちぎる、かじる場面（持てない）。手に持ってかじるパンは `props/flatbread`
- 置き方: `stages/room`（`style` は `medieval`、机は `wood`、幅5.6 m、奥行き4.6 m）の `table-middle`、人は `behind-table`
- 撮り方: パンを狙う接写で大きく映る。裏側から撮る（`from` が `back`）と、机の後ろの人の手が画面の端に入る
- 近い物: 手に持ってかじる食パン1枚は `props/bread`

貧しい家の父が、机のパン一つを見て話す台本。このまま動く。

```json
{ "format": 2, "title": "一週間のパン", "seed": 1,
  "stages": {"home": {"name": "まずしい家", "like": "room", "values": {"style": "medieval", "wide": 5.6, "deep": 4.6, "high": 2.6, "table": "wood", "switch": "none"}}},
  "cast": [{"id": "ann", "name": "父", "person": {"seed": 1761, "sex": 1, "age": 39, "wear": {"top": "shirtVest", "over": "none", "bottom": "straight", "shoes": "leather", "overColour": "#6b443a", "topColour": "#e8e2d4", "bottomColour": "#4a4640"}}}],
  "props": [{"id": "it", "name": "パン", "prop": "oneloaf"}],
  "scenes": [{ "id": "s1", "title": "一週間のパン", "stage": "home", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "behind-table", "it": "table-middle"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "close", "from": "back"},
        {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "chest", "with": "it"},
        {"id": "e4", "do": "look", "who": "ann", "at": "it"},
        {"id": "e5", "do": "say", "who": "ann", "text": "今週のパンは、これ一つだ。"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "close", "from": "back"},
        {"id": "e7", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-03f163 -->
