# 川を流れてくる赤い漆の箸（一膳のおはし）

赤い漆塗りの箸が二本そろった一膳で、端に金色の帯が入り、先は黒い。長さは26 cmほど。水に浮いて川を流れ、人が拾い上げられる。
日本の昔話や神話の場面に合う絵柄。

- 使える所: JSON の台本
- 別名: 箸、はし、おはし、お箸、一膳の箸、塗り箸、漆の箸、赤い箸、食器、流れてくる箸、流れる箸、浮かぶ箸、拾う箸、川上の目印、ヤマタノオロチ、chopsticks、lacquered chopsticks
- 向く: 川上から箸が流れてきて、だれかが上流に住んでいると気づく場面（スサノオの話）、拾った箸を手に持って見つめる場面
- 向かない: 箸でご飯をつまんで食べる場面（食べる動きは無い）。皿に盛った食べ物は `props/plate`
- 置き方: `stages/river-bank` なら、これは `upstream`、人は `bank` から `shallows` へ下りて拾う。町の川なら `stages/stone-bridge` の `upriver` から流せる
- 撮り方: 引きでは水面の小さな赤い線にしか見えない。箸に寄るか、拾った後の接写で、両手に持った箸がはっきり見える
- 近い物: 川を行く舟は `props/boat`

旅の男が、川を流れてきた箸を拾う台本。このまま動く。

```json
{ "format": 2, "title": "川を流れてきた箸", "seed": 1,
  "cast": [
    {"id": "man", "name": "旅の男", "person": {"seed": 4020, "sex": 1, "age": 28, "costume": "oldJapan.samurai"}}],
  "props": [{"id": "sticks", "name": "箸", "prop": "chopsticks"}],
  "scenes": [{ "id": "s1", "title": "川辺", "stage": "river-bank", "time": "day", "seen": "as-film",
    "begins": {"at": {"man": "bank", "sticks": "upstream"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "drift", "what": "sticks", "along": "river-flow"},
        {"id": "e3", "do": "walk", "who": "man", "to": "shallows"},
        {"id": "e4", "do": "narrate", "text": "川上から、何かが流れてきました。"} ] },
      { "id": "b2", "events": [
        {"id": "e5", "do": "shot", "shot": "medium"},
        {"id": "e6", "do": "pickUp", "who": "man", "what": "sticks"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "man", "size": "knees"},
        {"id": "e8", "do": "look", "who": "man", "at": "sticks"},
        {"id": "e9", "do": "say", "who": "man", "text": "これは、お箸じゃないか。"} ] },
      { "id": "b4", "events": [
        {"id": "e10", "do": "shot", "on": "sticks", "size": "close"},
        {"id": "e11", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 3-7a2c00 -->
