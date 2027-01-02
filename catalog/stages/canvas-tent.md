# 帆布の大きなテントの中（馬の実験）

縞の帆布の壁と屋根を木の柱が支える大きなテントの中で、床は丸石。右奥の開いた口から外の煉瓦の建物が見える。中は薄暗く、真ん中は馬が立てるほど広い。百年ほど前の実験の場を思わせる作り物。

- 使える所: JSON の台本
- 別名: テント、天幕、仮設小屋、帆布の小屋、サーカスの裏、見世物小屋、秘密の実験室、馬の実験、野営の幕舎、賢いハンス、tent interior、marquee
- 向く: 人目を避けて、学者が札を見せて馬に答えさせる実験の場面。研究者が飼い主と結果を確かめる場面
- 向かない: 野山でのキャンプや、テントを外から見る場面（中だけの舞台。森は `stages/forest-pond`）
- 置き方: 馬は `ring`、札の台は `easel`、札を見ない二人は `behind-the-easel`・`behind-the-easel-beside`
- 撮り方: `the-card` は馬の脚越しに札の数字と後ろの二人が入る。胸までの寄りでは帆布の壁が背景になる
- 近い物: テントを張った外の中庭は `stages/apartment-court`

研究者と飼い主が札の陰に立ち、馬が数をたたく台本。このまま動く。

```json
{ "format": 2, "title": "テントの中の実験", "seed": 1,
  "cast": [
    {"id": "osten", "name": "飼い主", "person": {"seed": 1904, "sex": 1, "age": 68, "costume": "gaslight.gentleman"}},
    {"id": "pfungst", "name": "研究者", "person": {"seed": 1905, "sex": 1, "age": 30, "costume": "gaslight.inventor"}}],
  "props": [
    {"id": "hans", "name": "馬", "prop": "horse", "values": {"breed": "trotter", "coat": "black", "star": "star", "tack": "halter"}},
    {"id": "eight", "name": "八の札", "prop": "board", "values": {"kind": "white", "words": "8", "letters": 0.42, "wide": 0.6, "from": "middle", "stands": "easel"}}],
  "scenes": [{ "id": "s1", "title": "テントの中の実験", "stage": "canvas-tent", "time": "day", "seen": "as-film",
    "begins": {"at": {"hans": "ring", "osten": "behind-the-easel", "eight": "easel", "pfungst": "behind-the-easel-beside"}, "faces": {"osten": "hans", "pfungst": "hans"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "wait", "long": "long"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "pfungst", "size": "chest"},
        {"id": "e4", "do": "say", "who": "pfungst", "text": "札の数字は、馬にしか見えません。"} ] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "shot": "the-card"},
        {"id": "e6", "do": "act", "what": "hans", "how": "tap", "times": 8, "asks": "osten"} ] },
      { "id": "b4", "events": [
        {"id": "e7", "do": "shot", "on": "osten", "size": "chest"},
        {"id": "e8", "do": "say", "who": "osten", "text": "さて、何回だったかな。"} ] } ] }] }
```

<!-- 確かめた版 2-3124d3 -->
