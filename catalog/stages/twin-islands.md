# 南の海の島の浜（向こうに緑の山の島）

砂に草がまじる広い空き地をヤシの木が囲み、その間に青い海と緑の山が見える。空から見ると、環の形の礁の中に山の島が2つ並ぶ。

- 使える所: JSON の台本
- 別名: 双子島、南の島、無人島、熱帯の浜、ヤシの浜、砂浜、南国、諸島、離島、海峡、南太平洋、ビーチ、tropical island、beach
- 向く: 南の島に来た二人が、海と向こうの山を前に話す場面。空から島の全体を見せて、舞台がどこかを伝える画
- 向かない: 家並みの前に海がある町。代わりは `stages/seaside-town`
- 置き方: `stages/twin-islands`。二人は `beach-middle` と `beach-beside`、林から来る人は `palms`
- 人の後ろ: ヤシの幹と海、浜の向こうの緑
- 撮り方: 話す顔は胸までの寄り、島の全体は `island`。`above` は斜め上から、砂浜とヤシの木の向こうに海まで入る

林から来た一人が、浜で相手と話す台本。このまま動く。

```json
{ "format": 2, "title": "向こうの島", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "向こうの島", "stage": "twin-islands", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "palms", "ben": "beach-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "beach-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "medium"},
        {"id": "e4", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e5", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e6", "do": "say", "who": "ann", "text": "向こうにも、山があるね。"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "ben", "size": "chest"},
        {"id": "e8", "do": "say", "who": "ben", "text": "舟があれば渡れるかな。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "shore"},
        {"id": "e10", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 1-8dbc7e -->
