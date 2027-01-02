# 壁の電灯スイッチ（明かりをつける、消す）

壁に付いた小さな縦長の板のスイッチで、人が指で押すと天井の明かりがつくか消える。大きさは手のひらほどで、引きではほとんど点にしか見えない。いまの家の物。

- 使える所: JSON の台本
- 別名: スイッチ、電灯のスイッチ、照明スイッチ、電気のスイッチ、壁のスイッチ、明かり、灯り、照明、配線器具、light switch、wall switch
- 向く: 寝る前に電気を消して「おやすみ」と言う場面、暗くする場面、暗い部屋に入って点灯する場面
- 向かない: 電灯が無い昔の部屋（舞台の値 switch を none）。橋を動かすような大きなレバーは `props/lever`
- 置き方: 舞台 `stages/room` と `stages/kitchen` の備え付けで、備え付けの名前は light。小道具の欄には書けない。使う人は部屋なら `inside-door`、台所なら `door`
- 撮り方: 部屋では見る場所 `at-the-door` でスイッチと指が映る。`wide` は部屋の暗さの変化が分かる。昼の台所では、消しても天井の器具の光が消えるだけで、ほとんど変わらない
- 時間: 押すのは約3秒。暗さは押した瞬間に切り替わる
- 注意: 夕方と夜は初めからついているので、つける出来事は書けない

夜、人が部屋の明かりを消して「おやすみ」と言う台本。このまま動く。

```json
{ "format": 2, "title": "おやすみ", "seed": 1,
  "stages": {"bedroom": {"name": "部屋", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "部屋", "stage": "bedroom", "time": "night", "seen": "as-film",
    "begins": {"at": {"ken": "inside-door"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "at-the-door"}, {"id": "e2", "do": "say", "who": "ken", "text": "もう寝よう。"}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "shot": "at-the-door"}, {"id": "e5", "do": "use", "who": "ken", "what": "light", "how": "turn-off"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "shot": "wide"}, {"id": "e7", "do": "say", "who": "ken", "text": "おやすみ。"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

- 夕方にする: 場面の `time` を `evening` にする（西日が残り、消してもあまり暗くならない）

<!-- 確かめた版 1-cca69a -->
