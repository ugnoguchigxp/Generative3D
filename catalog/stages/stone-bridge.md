# 石のアーチ橋が架かる運河の町（石造りの家とガス灯）

灰色の石を積んだ家の間を運河が流れ、丸い石のアーチ橋が両岸を結ぶ。石畳の岸にガス灯、ベンチ、丸い植木鉢があり、手漕ぎの舟がつないである。遠くは丘と林で、昔のヨーロッパを思わせる作り物の町。

- 使える所: JSON の台本
- 別名: 石橋、アーチ橋、眼鏡橋の川、運河の町、水路の町、石造りの町並み、ヨーロッパの川辺、橋のたもと、ガス灯の町、中世風の町、古い欧州の都市、stone bridge、canal town
- 向く: 二人が橋の上で待ち合わせて話し、下をくぐる舟を眺める場面。橋を見せながら、町の謎や数の話を語る場面
- 向かない: 舟に乗って進む場面（舟の立ち位置は舟だけが使う。舟の座席は `stages/boat-seat`）
- 置き方: 橋の上は `mid-bridge`・`mid-bridge-beside`、橋へ来る人は `left-bank`。舟は `upriver` に置いて手前へ流す
- 人の後ろ: 橋の上の人を胸までの寄りで撮ると、石造りの家と岸のベンチが後ろに入る
- 撮り方: 水面近くからの `low-over-the-water` は、アーチと舟が大きく、橋の上の人は欄干の上の半身が小さく写る
- 値: `bridge` を `bascule` にすると、灰色の鋼の跳ね橋に変わる。手漕ぎの舟は閉じたままでも下を通る
- 近い物: 煉瓦の町の白い跳ね橋は `stages/dutch-canal`、白い石の太鼓橋は `stages/water-town`、井戸や教会のある運河の町は `stages/venice`

橋の上の人のところへ相手が来て、下を舟がくぐる台本。このまま動く。

```json
{ "format": 2, "title": "石橋の上で待つ", "seed": 1,
  "cast": [
    {"id": "lina", "name": "リナ", "person": {"seed": 1, "sex": -1, "age": 28, "costume": "gaslight.maid"}},
    {"id": "jan", "name": "ヤン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "gaslight.gentleman"}}],
  "props": [
    {"id": "ship", "name": "舟", "prop": "boat", "values": {"kind": "rowing"}}],
  "scenes": [{ "id": "s1", "title": "石橋の上で待つ", "stage": "stone-bridge", "time": "day", "seen": "as-film",
    "begins": {"at": {"lina": "mid-bridge", "jan": "left-bank", "ship": "upriver"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "jan", "to": "mid-bridge-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "lina", "size": "chest"},
        {"id": "e4", "do": "look", "who": "lina", "at": "jan"},
        {"id": "e5", "do": "say", "who": "lina", "text": "ほら、舟が来る。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "low-over-the-water"},
        {"id": "e7", "do": "drift", "what": "ship", "along": "towards-us"} ] } ] }] }
```

<!-- 確かめた版 2-5e2412 -->
