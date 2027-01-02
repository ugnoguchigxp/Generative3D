# ひだのある布のカーテンと、壁に留める棒

縦のひだが付いた厚手の布が、両端に留め具のある細い棒から床まで垂れる。両開き、片側寄せ、金色の帯で左右を束ねた形がある。簡素な絵柄で、西洋風の部屋や舞台の幕に合う。

- 使える所: JSON の台本
- 別名: カーテン、幕、窓掛け、ドレープ、仕切りの布、引き幕、緞帳、カーテンレール、お披露目の幕、ひだ付きの布、curtain、drape
- 向く: 寝室や劇場で、窓や舞台の前に掛けた画。閉じた幕で、舞台や試着室の奥を隠す画
- 向かない: 場面の中で開け閉めする幕。上へ巻き上がる幕
- 向かない: 人の背より高い、幅の広い白い仕切り幕は `props/clothscreen`
- 置き方: 部屋の壁に掛かる。初めは奥の壁で、窓の前にも掛かる。左や右と言えば横の壁
- 注意: 屋外では掛ける壁が無いので、使えない
- 撮り方: 正面から撮る。真横からは、薄い一本の線にしか見えない
- 帯: `tied` の金色の帯が布を絞るのは、半分より広く開けたとき（例の0.8）。閉じ気味では、帯は布の外の端に掛かっている
- 近い物: 台本で舞台の幕が開く題は `props/titlepiece` の値 `with`

| 値 `kind` | 姿 |
| --- | --- |
| `pair` | 左右二枚。閉じきると一面の布になり、開ききると両端の細い束になる |
| `left`・`right` | 一枚の布を、正面から見て左か右へ寄せる |
| `tied` | 左右二枚を、中ほどの金色の帯で絞る |

`stuff` は緑・深い赤・生成りの毛、青い綿、青緑がかった灰の麻、白い綿。`rod` は真鍮・黒・銀色・焦げ茶の色の違い。

小さな劇場の台本。このまま動く。

```json
{ "format": 2, "title": "幕のある舞台", "seed": 1,
  "stages": {"place": {"name": "小さな劇場", "like": "room", "set": {"laid": 2, "things": [
        {"id": "drape", "prop": "curtain", "values": {"wide": 3}, "at": {"in": "back"}},
        {"id": "chairs", "prop": "chair", "at": {"in": "front"}, "row": {"across": 4}, "faces": "back"}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "小さな劇場", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "もうすぐ幕が開きます。"}]}]}] }
```

<!-- 確かめた版 1-0d8d9c -->
