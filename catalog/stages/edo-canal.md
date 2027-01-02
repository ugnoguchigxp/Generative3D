# 赤い太鼓橋が架かる江戸の堀（町家と桜）

黒っぽい板壁と瓦屋根の町家の間を堀が流れ、擬宝珠の付いた赤い木の反り橋が架かる。岸には桜、石灯籠、板の腰掛けがあり、平たい和船がつないである。昔の日本の町を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 江戸の町、太鼓橋、赤い橋、反り橋、城下町の堀、掘割、町人の町、時代劇の町並み、和船の水路、花見の川辺、桜並木の運河、Edo canal、Japanese red bridge
- 向く: 時代劇で、師匠と弟子が橋の上で春の話をする場面。橋の下を和船が通るのを見せる場面
- 向かない: 寺の庭の池のほとりの場面（代わりは `stages/garden-pond`）
- 置き方: 橋の上は `mid-bridge`・`mid-bridge-beside`、橋へ来る人は `left-bank`。和船は `upriver` に置いて手前へ流す
- 人の後ろ: 胸までの寄りでは町家の板壁と橋の擬宝珠が後ろに入り、二人の引きでは堀の先と桜が見える
- 撮り方: 水面近くからの `low-over-the-water` で、赤い橋の全体と橋の上の二人、下を通る舟が一度に入る
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 白い石の太鼓橋と黒い苫舟の中国の町は `stages/water-town`、石の家の運河は `stages/stone-bridge`、土の川辺は `stages/river-bank`

橋の上の先生に娘が寄り、和船が下をくぐる台本。このまま動く。

```json
{ "format": 2, "title": "太鼓橋の上で", "seed": 1,
  "cast": [
    {"id": "sen", "name": "先生", "person": {"seed": 2, "sex": 1, "age": 55, "costume": "oldJapan.townsman"}},
    {"id": "mio", "name": "娘", "person": {"seed": 1, "sex": -1, "age": 22, "costume": "oldJapan.villager"}}],
  "props": [
    {"id": "ship", "name": "舟", "prop": "boat", "values": {"kind": "wasen"}}],
  "scenes": [{ "id": "s1", "title": "太鼓橋の上で", "stage": "edo-canal", "time": "day", "seen": "as-film",
    "begins": {"at": {"sen": "mid-bridge", "mio": "left-bank", "ship": "upriver"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "mio", "to": "mid-bridge-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "sen", "size": "chest"},
        {"id": "e4", "do": "look", "who": "sen", "at": "mio"},
        {"id": "e5", "do": "say", "who": "sen", "text": "桜が、よく咲いたね。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "low-over-the-water"},
        {"id": "e7", "do": "drift", "what": "ship", "along": "towards-us"} ] } ] }] }
```

<!-- 確かめた版 2-a72b40 -->
