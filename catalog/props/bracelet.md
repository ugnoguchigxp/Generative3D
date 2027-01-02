# 腕輪（手首にはめるバングル・ブレスレット・数珠つなぎの輪）

手首にはめる直径約7 cmの輪。初めは飾りの無い金色の丸い輪で、淡い平塗りの簡素な絵柄。床では平らに寝る。

- 使える所: JSON の台本
- 別名: 腕輪、うでわ、ブレスレット、バングル、腕飾り、手首の飾り、ビーズの腕輪、金の腕輪、装身具、アクセサリー、装飾品、jewelry、宝石店、bracelet、bangle、cuff、wristband、北欧神話の神具、ドラウプニル、オーディンの腕輪、ねじり細工、Draupnir
- 向く: 人が相手の手首に腕輪をはめて贈り物にする場面、もらった人が手を口元に寄せて腕輪を見せる場面、形見の腕輪を着けている人の話
- 向かない: 指にはめる場面は `props/ring`。文字盤を見て時刻を読む腕時計の場面は、この輪に文字盤が無いので使えない
- 置き方: 初めから着けるときは、置き場に人の名前を書く。着くのは左の手首。床に置くなら `stages/room`（机を無し）の `floor-middle` で、人は隣に立てる
- 撮り方: 着けた腕輪は、人を狙う全身かひざから上の寄りで左手首に見える。胸から上では、手を下ろしていると画面の外
- 撮り方: 腕輪を狙った胸までの寄りや接写は顔と胸を映し、手首は入らない。胸から上で見せるには、身ぶり `shy` で左手首を顔の横に上げる
- 撮り方: 床の腕輪は、腕輪を狙う接写で画面の幅の1割弱。胸までより引くと、輪と分かりにくい
- 時間: 自分や相手に着ける動きは5.4秒、外して手に持つ動きは4.6秒
- 撮り方: 自分で着け外しする間は左の前腕を体の前に出すので、手元はひざから上の寄りで見える
- 近い物: 首にかける輪は `props/pendant`

| 値 `kind` | 姿 |
| --- | --- |
| `bangle` | 切れ目の無い丸い輪 |
| `cuff` | 一か所が開いた幅のある輪 |
| `chain` | 小さな環をつないだ鎖 |
| `beads` | 白っぽい小さな玉を連ねた輪 |
| `draupnir` | ドラウプニル。2本の金属線が交互に重なる。金のねじり細工は `stuff` を `gold`、`thick` を0.011にする |

| ほかの値 | 姿 |
| --- | --- |
| `count` の `one`・`two`・`three` | 輪が1本、2本、3本に重なる |
| `charm` の `none`・`drop`・`bead` | 飾り無し。`drop` と `bead` は手前の縁に小さな粒が一つ下がる。引くと分からない |
| `stuff` | 色だけ。`gold`、`silver`（青灰）、`rose-gold`（赤茶）、`brass`（くすんだ褐色）、`black-steel`、`brown-leather`、`walnut` |
| `accent` | 玉の色。`pearl` 白、`ruby` 暗い赤、`sapphire` 紺、`emerald` 深緑。`amber` と `gem` は透けて見えにくい。`bangle` では変わらない |

部屋で、アンが床の腕輪を拾ってミアの左手首にはめ、ミアが喜ぶ台本。

```json
{ "format": 2, "title": "腕輪を譲る", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"table": "none"}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"necklace": "none", "watch": "none"}, "costume": "today.everyday"}},
    {"id": "mia", "name": "ミア", "person": {"seed": 3, "sex": 0, "age": 19, "wear": {"necklace": "none", "watch": "none"}, "costume": "today.everyday"}}],
  "props": [{"id": "bracelet", "name": "腕輪", "prop": "bracelet", "values": {"thick": 0.012}}],
  "scenes": [{ "id": "s1", "title": "腕輪を譲る", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "floor-middle", "mia": "floor-middle-beside", "bracelet": "floor-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "mia", "size": "whole"},
        {"id": "e2", "do": "pickUp", "who": "ann", "what": "bracelet"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "mia", "size": "knees"},
        {"id": "e4", "do": "use", "who": "ann", "what": "bracelet", "how": "put-on", "on": "mia"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "mia", "size": "chest", "from": "front"},
        {"id": "e6", "do": "gesture", "who": "mia", "how": "shy"},
        {"id": "e7", "do": "say", "who": "mia", "text": "わあ、この腕輪、もらっていいの。"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e9", "do": "say", "who": "ann", "text": "大事にしてね。"}] }] }] }
```

- 数珠のようにする: `values` に `"kind": "beads"` を足す
- 初めから着けておく: `begins` の `bracelet` を `"mia"` にして、拾う拍と着ける拍を外す

<!-- 確かめた版 1-0e3314 -->
