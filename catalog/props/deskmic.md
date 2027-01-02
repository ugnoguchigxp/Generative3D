# 会議用の卓上マイク（グースネック）

四角い台から細い黒い首が話者へ曲がり、先に丸い風防が付く。首の先の輪と台のスイッチに赤い表示灯がある。

- 使える所: JSON の台本
- 別名: 卓上マイク、会議マイク、グースネックマイク、マイクロホン、演台のマイク、証言台のマイク、法廷のマイク、会議室、卓上型、desk microphone、conference microphone、gooseneck
- 向く: 証人が証言台で話す。裁判官の机の前に並べて発言者の表示灯を点ける。
- 向かない: 1950年代の角形の放送マイクには `props/tablemic` を使う。
- 置き方: 机の上に立て、`faces` で話す人へ向ける
- 値: `rise` で首の高さを変える。
- 撮り方: 真横から首の曲がりが見える。真上では首とスイッチが重なる。

会議室の台本。このまま動く。

```json
{ "format": 2, "title": "会議のマイク", "seed": 1,
  "stages": {"place": {"name": "会議室", "like": "room", "set": {"laid": 2, "things": [
        {"id": "desk", "prop": "table", "values": {"wide": 1.8}, "at": {"in": "middle"}},
        {"id": "mic", "prop": "deskmic", "at": {"on": "desk"}},
        {"id": "screen", "prop": "bigscreen", "at": {"in": "back"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "会議室", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "それでは会議を始めます。"}]}]}] }
```

<!-- 確かめた版 1-877ff7 -->
