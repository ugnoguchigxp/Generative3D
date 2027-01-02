# 紙パックの牛乳（口の開いた屋根形のパックから、カップに注ぐ）

屋根の形の口が開いた四角い紙パックで、白っぽい胴に紺の帯が一本ある。高さ約24 cm。片手で体の前に持ち、傾けて注ぐ。

- 使える所: JSON の台本
- 別名: 牛乳、ミルク、紙パック、牛乳パック、乳、飲み物、朝食、台所、冷蔵庫の物、食料品店、牧場、milk、carton
- 向く: 朝ごはんの台所で、人がカップに牛乳を注いで勧め、パックを食卓に置く場面
- 向かない: パックに口をつけて飲む場面（使う動きは注ぐだけ。飲む芝居は `props/mug`）
- 向かない: 使い切って空になる場面（中身は無くならない）
- 置き方: `stages/kitchen` で人は `dining`、カップは `table-corner`、パックは `table-middle` に置く。調理台なら `counter-right`
- 撮り方: 注ぐ組は、カップも入れて人のひざまでの寄りにすると、顔と手元が入る。卓上の見る場所は頭が切れる
- 時間: 注ぐのは約6秒。注いだカップは満ちて、もう一度注ぐと台本が止まる
- 近い物: 湯や茶を注ぐのは `props/kettle`

人が牛乳を注いで勧め、パックを置く台本。このまま動く。

```json
{ "format": 2, "title": "牛乳を注ぐ", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "milk", "name": "牛乳", "prop": "milk"}, {"id": "cup", "name": "カップ", "prop": "mug", "values": {"drink": "milk"}}],
  "scenes": [{ "id": "s1", "title": "牛乳を注ぐ", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "milk": "ann", "cup": "table-corner"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "cup"}, {"id": "e2", "do": "use", "who": "ann", "what": "milk", "how": "pour", "on": "cup"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "牛乳を、どうぞ。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole", "with": "milk"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "milk", "at": "table-middle"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "milk", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-bd15f5 -->
