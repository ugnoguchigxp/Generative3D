# 台所のガスこんろ（2口。つまみを回すと青い火がつく）

調理台に載った、金属の天板の2口のガスこんろで、黒い五徳と黒いつまみがある。手前の人がつまみを操作すると、1口に青い炎の輪がつき、消すと炎が無くなる。いまの家の物で、色を抑えた平らな陰影の絵柄。幅は約56 cm。

- 使える所: JSON の台本
- 別名: こんろ、コンロ、ガスこんろ、ガスレンジ、レンジ台、火口、調理器具、台所の火、gas hob、stove、cooktop、burner
- 向く: 台所で湯をわかす場面。料理の前に火をつける、終わって火を消す場面。やかんの下の炎を見せる画
- 向かない: たき火やかまどの火（`stages/old-house` にかまどがある）。物が燃え広がる火事の画
- 置き方: 舞台 `stages/kitchen` の備え付けで、備え付けの名前は fire。小道具の欄には書けず、値も台本では変えられない。使う人は立ち位置 `cooker`。やかんは初めの位置を `cooker` にすると炎の上に載る
- 撮り方: 見る場所 `stovetop` で炎と手元が大きく映る。使う人の顔は映らないので、話すところは `counter` に切り替える
- 時間: つけるのも消すのも約3秒。消すまで燃え続ける

人がやかんを載せたこんろに火をつけ、消す台本。このまま動く。

```json
{ "format": 2, "title": "湯をわかす", "seed": 1,
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "kettle", "name": "やかん", "prop": "kettle"}],
  "scenes": [{ "id": "s1", "title": "台所", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ken": "cooker", "kettle": "cooker"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "stovetop"}, {"id": "e2", "do": "use", "who": "ken", "what": "fire", "how": "turn-on"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "stovetop"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "counter"}, {"id": "e6", "do": "say", "who": "ken", "text": "お湯がわくまで、少し待ちます。"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "shot": "stovetop"}, {"id": "e9", "do": "use", "who": "ken", "what": "fire", "how": "turn-off"}]},
      {"id": "b5", "events": [{"id": "e10", "do": "shot", "shot": "counter"}, {"id": "e11", "do": "say", "who": "ken", "text": "わきました。"}, {"id": "e12", "do": "wait", "long": "long"}]} ] }] }
```

- やかんを無くす: `props` と初めの位置からやかんを消し、台詞を火の話にする
- 夜にする: 場面の `time` を `night` にする

<!-- 確かめた版 1-de5857 -->
