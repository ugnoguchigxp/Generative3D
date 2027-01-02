# 部屋の扉（片開きのドア。開けて部屋に入る）

白く塗った鏡板の片開きドアで、丸いノブが付き、壁の戸口にはまる。廊下側から押すと室内へ開き、向こうに立つ人が見える。室内からはノブを引いて開ける。高さは大人の背丈より少し高い。

- 使える所: JSON の台本
- 別名: ドア、扉、戸、部屋のドア、出入り口、戸口、玄関、片開き戸、板戸、door、doorway、entrance
- 向く: 帰宅して扉を開ける人が、部屋に入り「ただいま」と言う場面。室内の人の前で部屋を出て行く場面
- 向かない: 引き戸、ふすま、両開きの扉、ガラス戸の開け閉め（開くのは片開きの3種だけ）。鍵を開ける場面
- 置き方: 舞台 `stages/room` の値 entrance を swing（押して開ける扉）にすると、備え付けの扉になる。外の人は `outside-door`、内の人は `inside-door`。机は無し（値 table を none）にする
- 形: 舞台の値 `door` で鏡板の `panelled`、平らな `flush`、鉄の帯を打った板の `plank` を選べる。幅は値 `doorWide`
- 撮り方: 見る場所 `at-the-door` で室内から扉全体と入って来る人が映る。`at-the-handle` は室内で引く手元で、長い髪の人はかがむと顔が隠れる
- 時間: 開けるのは約3秒。開いた扉は閉まらず、そのまま残る。閉める使い方は無い
- 注意: 開くまで戸口は通れない。開ける出来事の次の拍で歩かせる
- 近い物: 扉は閉じたまま小窓だけが開く大きな門は `props/porterdoor`

人が廊下からドアを開け、部屋に入って話す台本。このまま動く。

```json
{ "format": 2, "title": "ただいま", "seed": 1,
  "stages": {"hall": {"name": "部屋", "like": "room", "values": {"entrance": "swing", "table": "none"}}},
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "部屋", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": {"at": {"ken": "outside-door"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "at-the-door"}, {"id": "e2", "do": "use", "who": "ken", "what": "door", "how": "open"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "at-the-door"}, {"id": "e4", "do": "walk", "who": "ken", "to": "floor-middle"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e6", "do": "say", "who": "ken", "text": "ただいま。"}, {"id": "e7", "do": "wait", "long": "long"}]} ] }] }
```

- 板の扉にする: 舞台の値に `"door": "plank"` を足す
- 平らな扉にする: 舞台の値に `"door": "flush"` を足す
- 広い扉にする: 舞台の値に `"doorWide": 1.2` を足す

<!-- 確かめた版 1-12945b -->
