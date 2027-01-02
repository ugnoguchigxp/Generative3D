# 環礁の低い砂の島（ヤシの間に広い礁湖）

砂に草がまじる広い空き地を、ヤシの木と低い茂みが囲む。先に広い礁湖と、遠くに細長い砂州が見える。山は見えない。

- 使える所: JSON の台本
- 別名: 環礁、礁湖、ラグーン、珊瑚礁の島、南の島、無人島、熱帯の浜、ヤシの浜、白い砂浜、南太平洋、漂着した島、atoll、lagoon
- 向く: 南の島の浜で、二人が広い海の色を前に話す場面。空から環の形の礁を見せる画
- 向かない: 家並みの前に海がある町。代わりは `stages/seaside-town`
- 置き方: `stages/atoll`。二人は `beach-middle` と `beach-beside`、林から来る人は `palms`
- 人の後ろ: ヤシと低い茂み、礁湖と遠くの砂州
- 撮り方: 話す顔は胸までの寄り、環礁の全体は `island`。`above` は斜め上から、砂浜とヤシの木の向こうに海まで入る
- 近い物: 向こうに緑の山の島が見える浜は `stages/twin-islands`

林から来た一人が、浜で相手と話す台本。このまま動く。

```json
{ "format": 2, "title": "礁湖の浜", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "礁湖の浜", "stage": "atoll", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "palms", "ben": "beach-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "beach-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "medium"},
        {"id": "e4", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e5", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e6", "do": "say", "who": "ann", "text": "海の色が、きれい。"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "ben", "size": "chest"},
        {"id": "e8", "do": "say", "who": "ben", "text": "ずっと向こうまで島が続くね。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "shore"},
        {"id": "e10", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 1-6c7e79 -->
