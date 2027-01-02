# 布団と枕を整えた、木の枠のベッド

木の枠に白い敷布と枕、紺の掛け布団を整えた一人用のベッド。初めは頭と足の側に板が立ち、天蓋、格子の頭板、引き出し付きの台にも変えられる。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 寝台、ベット、寝床、床（とこ）、シングルベッド、天蓋付きベッド、病院のベッド、寝室の家具、bed、bedroom
- 向く: 就寝前の寝室や宿の部屋で、眠れない人が縁に腰かけて、立っている相手と話す。病室の白いベッドに腰かける。お姫様や王の天蓋付きの寝台の前
- 向かない: ベッドに寝る場面（床か `props/rug` の上なら、横になって眠れる）。二人で並んで腰かける場面（`props/stool` を隣り合わせに置く）
- 置き方: `stages/room` では、座る人と同じ `by-the-window` に置き、相手を `floor-middle` に立たせる。`floor-middle` に置くなら部屋の机を無くす（めり込む）
- 撮り方: 窓ぎわに置き、座る人を正面から膝までの寄りで撮ると、顔とベッドの大部分が映る。二人の全身と部屋の全景では、頭の板が右端で切れる
- 時間: 腰かけるのは約2.5〜4秒、立つのは約2秒
- 近い物: 病院の寝台で、布団の中に脚を入れて座るのは `props/sickbed`。こちらは縁に腰かける

| 値 `headboard` | 姿 |
| --- | --- |
| `board`（初めの値）、`arched` | まっすぐな板、上が丸い山形の板 |
| `padded` | 布団の色の布を張った板 |
| `bars`、`none` | 縦の格子、頭の板が無い |

| 値 | 姿 |
| --- | --- |
| `posts`: `tall`、`canopy` | 四隅に高い柱。柱の上に布の天蓋 |
| `stands`: `box`、`drawers` | 床まで箱。箱の前に引き出し2つ |
| `bedding`: `tucked`、`folded`、`sheet` | 垂れない布団。足元に畳んだ布団。敷布と枕だけ |
| `footboard`: `none` | 足の側の板が無い |
| `headside`: `left` | 頭が左（初めは右） |

色だけの値: `fabric` は `upholstery` が薄い灰茶、`felt` が青灰、`nap-blue` が紺、`cushion-red` がくすんだ赤。

寝室で、ベッドの縁に腰かけた人が話す台本。このまま動く。

```json
{ "format": 2, "title": "眠れない夜", "seed": 1,
  "stages": { "shinshitsu": { "name": "寝室", "like": "room", "values": { "table": "none" } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30, "costume": "today.everyday" } },
    { "id": "ben", "name": "ベン", "person": { "seed": 2, "sex": 1, "age": 32, "costume": "today.everyday" } }],
  "props": [{ "id": "bed", "name": "ベッド", "prop": "bed" }],
  "scenes": [{ "id": "s1", "title": "寝室", "stage": "shinshitsu", "time": "night", "seen": "as-film",
    "begins": { "at": { "ann": "by-the-window", "bed": "by-the-window", "ben": "floor-middle" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole" }, { "id": "e2", "do": "sit", "who": "ann", "on": "bed" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "size": "knees", "from": "front" }, { "id": "e4", "do": "say", "who": "ann", "text": "今日は眠れそうにないの。" }] }] }] }
```

- 天蓋の寝台にする: `bed` に `"values": { "posts": "canopy", "headboard": "arched", "fabric": "cushion-red", "wood": "walnut" }` を足す
- 病室の白いベッドにする: `bed` に `"values": { "headboard": "bars", "footboard": "none", "bedding": "sheet", "wood": "white-paint" }` を足す

<!-- 確かめた版 1-ed05bd -->
