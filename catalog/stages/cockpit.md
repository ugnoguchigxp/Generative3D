# 雲の上を飛ぶ旅客機の操縦室（コックピット）

操縦桿のある席2つと後ろの補助席、窓の下の計器盤、客室への扉がある狭い操縦室。窓の外は雲の海。
機体を外から見た姿は写らない。

- 使える所: JSON の台本
- 別名: 操縦室、コックピット、操縦席、機長席、副操縦士席、飛行機の中、旅客機の操縦席、操縦桿、パイロットの仕事場、航空機、cockpit、flight deck
- 向く: 機長と副操縦士が座って言葉を交わし、窓の外の滑走路が近づいて着陸する場面
- 向かない: 飛ぶ機体を外から見せる画。代わりは `stages/flight`
- 置き方: `stages/cockpit`。機長は `captain`、副操縦士は `first-officer` で、座る所は `captains-seat`・`first-officers-seat`
- 人の後ろ: 前から撮ると、客室への扉と補助席
- 撮り方: 座った二人の顔は `medium`、窓の外は `windscreen`（人は映らない）
- 着陸の景色: 小道具 `props/landing` を `by-the-locker` に置いて動かすと、夕方の窓の外に滑走路が現れる
- 時間: `props/landing` の `high` が 60 なら、動かして数秒で滑走路が目の前に広がる

座った二人の話のあと、窓の外の滑走路へ降りる台本。このまま動く。

```json
{ "format": 2, "title": "滑走路が見えた", "seed": 1,
  "stages": { "jet": {"name": "操縦室", "like": "cockpit"} },
  "cast": [{"id": "cap", "name": "機長", "person": {"seed": 3, "sex": 1, "age": 48, "costume": "today.office"}},
    {"id": "fo", "name": "副操縦士", "person": {"seed": 4, "sex": 0, "age": 30, "costume": "today.office"}}],
  "props": [{"id": "land", "name": "窓の外の滑走路", "prop": "landing", "values": {"high": 60}}],
  "scenes": [{ "id": "s1", "title": "滑走路が見えた", "stage": "jet", "time": "evening", "seen": "as-film",
    "begins": {"at": {"cap": "captain", "fo": "first-officer", "land": "by-the-locker"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "medium"},
        {"id": "e2", "do": "sit", "who": "cap", "on": "captains-seat", "already": true},
        {"id": "e3", "do": "sit", "who": "fo", "on": "first-officers-seat", "already": true},
        {"id": "e4", "do": "say", "who": "fo", "text": "滑走路が見えました。"} ] },
      { "id": "b2", "events": [
        {"id": "e5", "do": "shot", "shot": "windscreen"},
        {"id": "e6", "do": "comeOpen", "what": "land"},
        {"id": "e7", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e8", "do": "shot", "shot": "windscreen"},
        {"id": "e9", "do": "wait", "long": "long"} ] },
      { "id": "b4", "events": [
        {"id": "e10", "do": "shot", "shot": "windscreen"},
        {"id": "e11", "do": "wait", "long": "long"} ] },
      { "id": "b5", "events": [
        {"id": "e12", "do": "shot", "shot": "medium"},
        {"id": "e13", "do": "say", "who": "cap", "text": "よし、着いた。"} ] } ] }] }
```

- 昔の飛行機にする: `stages` の `values` に `"style": "classic"` を足す（壁が緑がかり、席が茶色になる）

<!-- 確かめた版 2-c8b40c -->
