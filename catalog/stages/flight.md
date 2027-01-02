# 旅客機を外から見る空と滑走路

雲の海、畑、滑走路のどれかを下にした空。人は立てない。旅客機は小道具 `props/airliner` を置くと現れる。

- 使える所: JSON の台本
- 別名: 空、大空、青空の上、雲の上、雲海、上空、滑走路、空港、飛行中の旅客機、飛行機の外観、畑の上空、sky、runway
- 向く: 旅客機が滑走路に車輪を着けて走り去る場面。話の題名の後ろや場面のつなぎに空を見せる画
- 向かない: 人が出て話す場面。機内なら `stages/cockpit`
- 置き方: `stages/flight` の `middle` に `props/airliner` を置く。下に見える物は値 `below`
- 撮り方: 着陸は `by-the-runway` のあと `down-the-runway`。`down-the-runway` では機体が遠く小さい
- 時間: 着陸は `props/airliner` を動かした時に車輪が着く。その前の間は降りてくる

| 値 `below` | 下に見える物 |
| --- | --- |
| `clouds` | 白い雲の海（初めの値） |
| `fields` | 畑と森と道。高さは値 `high` |
| `runway` | 草地の中の滑走路 |

旅客機が降りてきて着陸し、滑走路を遠ざかる台本。このまま動く。

```json
{ "format": 2, "title": "旅客機の着陸", "seed": 1,
  "stages": { "runway": {"name": "滑走路", "like": "flight", "values": {"below": "runway"}} },
  "cast": [],
  "props": [{"id": "plane", "name": "旅客機", "prop": "airliner", "values": {"does": "touches"}}],
  "scenes": [{ "id": "s1", "title": "旅客機の着陸", "stage": "runway", "time": "day", "seen": "as-film",
    "begins": {"at": {"plane": "middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "by-the-runway"},
        {"id": "e2", "do": "wait", "long": "long"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "by-the-runway"},
        {"id": "e4", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "shot": "by-the-runway"},
        {"id": "e6", "do": "comeOpen", "what": "plane"},
        {"id": "e7", "do": "wait", "long": "long"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "shot": "down-the-runway"},
        {"id": "e9", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 1-c78c03 -->
