# 食パンの厚切り一枚（手に持って、ひと口ずつかじるパン）

角の丸い厚切りの食パンで、白い中身に茶色い耳が付く。約12 cm四方、厚さ約2 cm。かじると縁が欠ける。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: パン、食パン、トースト、スライスパン、朝食、朝ごはん、軽食、食べ物、台所、食堂、パン屋、bread、toast
- 向く: 台所の食卓のそばで、食事をする人がパンをかじって食べ、味を言って置く場面
- 向かない: 丸ごとの大きなパンを切り分けて配る場面（形は、かじった所が欠けるだけ）
- 置き方: `stages/kitchen` で人は `dining`。初めから人に持たせ、置くときは `table-middle`
- 撮り方: 胸までの寄りは、人を狙うと食べる口元が入る。下げた手のパンは、ひざまでの寄りで顔と一緒に入る
- 撮り方: 置いたあと、パンを狙う接写にすると、かじった跡が大きく映る
- 注意: 口へ運ぶ間は、パンが水平になり、薄い板の端だけが見える
- 近い物: 小さな丸いパンは `props/flatbread`、板に載った大きな一塊は `props/oneloaf`

人がパンをかじり、食卓に置く台本。このまま動く。

```json
{ "format": 2, "title": "朝のパン", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "bread", "name": "パン", "prop": "bread"}],
  "scenes": [{ "id": "s1", "title": "朝のパン", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "bread": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e2", "do": "use", "who": "ann", "what": "bread", "how": "eat"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "bread", "how": "eat"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e6", "do": "say", "who": "ann", "text": "焼きたてで、おいしい。"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "whole", "with": "bread"}, {"id": "e8", "do": "putDown", "who": "ann", "what": "bread", "at": "table-middle"}] },
      { "id": "b5", "events": [{"id": "e9", "do": "shot", "on": "bread", "size": "close"}, {"id": "e10", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-e46bdc -->
