# 食べ物の入った冷蔵庫（扉を開け閉めする）

大人の背丈ほどの、白っぽい縦長の冷蔵庫。上の大きな扉を縦の取っ手で手前に開けると、棚に箱や瓶の形の食べ物が並ぶ。下の引き出しは開かない。いまの家の物で、中の食べ物は簡素な形。

- 使える所: JSON の台本
- 別名: 冷蔵庫、れいぞうこ、冷蔵、冷やす箱、家電、電化製品、台所の家電、食品の保管庫、fridge、refrigerator、appliance
- 向く: 台所で冷蔵庫を開けて中を確かめ、閉める場面。扉を開けて牛乳などが残っているかを確かめ、買い物に行くかを話す場面
- 向かない: 中の食べ物を取り出して持つ場面（中の物は飾り）。引き出しや冷凍室を開ける場面
- 置き方: 舞台 `stages/kitchen` の備え付けで、備え付けの名前は icebox。小道具の欄には書けず、値も台本では変えられない。使う人は立ち位置 `by-the-fridge`
- 撮り方: 見る場所 `into-the-fridge` は使う人の肩越しに棚が見える。`wide` は人の体で中が見えない。`counter` は開いた扉と使う人の横顔が映り、中は見えない
- 時間: 開けるのも閉めるのも約3秒。開けた扉は閉めるまで開いたまま
- 近い物: 物を入れて取り出せる蓋の箱は `props/chest`

人が冷蔵庫を開けて中を見て、閉める台本。このまま動く。

```json
{ "format": 2, "title": "冷蔵庫をのぞく", "seed": 1,
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "台所", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ken": "by-the-fridge"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "into-the-fridge"}, {"id": "e2", "do": "use", "who": "ken", "what": "icebox", "how": "open"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "into-the-fridge"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "counter"}, {"id": "e6", "do": "say", "who": "ken", "text": "牛乳は、まだあったかな。"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "shot": "into-the-fridge"}, {"id": "e9", "do": "use", "who": "ken", "what": "icebox", "how": "close"}]},
      {"id": "b5", "events": [{"id": "e10", "do": "shot", "shot": "counter"}, {"id": "e11", "do": "say", "who": "ken", "text": "買いに行こう。"}, {"id": "e12", "do": "wait", "long": "long"}]} ] }] }
```

- 夜にする: 場面の `time` を `night` にする
- 開いた所から始める: `begins` に `"are": { "icebox": "open" }` を足し、最初の拍を消す

<!-- 確かめた版 1-92994a -->
