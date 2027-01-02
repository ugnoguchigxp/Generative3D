# 放送のマイク（卓上の古いラジオ用マイク）

青い角ばった頭に横じまの網と黒い帯があり、黒い細い柱と丸い台で立つ。高さ約33 cm。
1950年ごろのラジオ放送のマイクの形で、動かない。作品では1952年の英国のラジオの話し合いの机に置いた。

- 使える所: JSON の台本
- 別名: マイク、マイクロフォン、放送用マイク、ラジオのマイク、卓上マイク、昔のマイク、レトロなマイク、ラジオ放送、放送室、録音室、microphone、mic、radio microphone
- 向く: 昔のラジオ局で、二人が机をはさんで向かい合う放送の場面
- 向かない: 手に持って歌ったりインタビューしたりする場面（持てない）
- 置き方: `stages/room`（値 table を four、`wide` 9、`deep` 8、`high` 3）の `table-middle`。二人は机の向かい合う席に座る
- 撮り方: マイクを狙った膝までの寄りで二人とマイクが入る。マイクを狙った接写は、形が大きく映る
- 近い物: 耳に当てて話す電話は `props/phone`

司会が客と向かい合い、マイクをはさんで放送を始める。このまま動く。

```json
{ "format": 2, "title": "放送のマイク", "seed": 1,
  "stages": {"radio": {"name": "放送の部屋", "like": "room", "values": {"table": "four", "wide": 9, "deep": 8, "high": 3, "windows": 0, "wallStuff": "slate-wall", "floorStuff": "carpet-floor", "trimStuff": "walnut", "doorStuff": "walnut", "lamps": 2, "lamp": "pendant", "sun": "none", "switch": "none"}}},
  "cast": [{"id": "host", "name": "司会", "person": {"seed": 21, "sex": 1, "age": 45, "costume": "midcentury.officeman"}}, {"id": "guest", "name": "学者", "person": {"seed": 4, "sex": 0, "age": 35, "costume": "midcentury.secretary"}}],
  "props": [{"id": "mic", "name": "マイク", "prop": "tablemic"}],
  "scenes": [{ "id": "s1", "title": "放送のマイク", "stage": "radio", "time": "evening", "seen": "as-film", "begins": {"at": {"host": "behind-table", "guest": "before-table", "mic": "table-middle"}, "faces": {"host": "guest", "guest": "host"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "mic", "size": "knees"}, {"id": "e2", "do": "sit", "who": "host", "on": "table-seat", "already": true}, {"id": "e3", "do": "sit", "who": "guest", "on": "table-seat-across", "already": true}, {"id": "e4", "do": "say", "who": "host", "text": "こんばんは。今夜は、考える機械の話です。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "mic", "size": "close", "how": "push-in"}, {"id": "e8", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e9", "do": "shot", "on": "mic", "size": "knees"}, {"id": "e10", "do": "say", "who": "host", "text": "機械は、いつ人に追いつくでしょう。"}]} ] }] }
```

<!-- 確かめた版 1-35f681 -->
