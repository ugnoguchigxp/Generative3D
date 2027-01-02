# 石畳と路面電車のレールがある、古い町の広場

砂色と灰色の混じる石畳にレールが走り、街灯の立つ、石造りの古い町の広場。奥に大きなアーチの高架橋と緑のガラスの丸屋根の温室があり、手すりと鉢植えが並ぶ。通りの先には時計の付いた門と緑の丸屋根の塔が見える。西洋風の架空の町で、時代は決まらない。

- 使える所: JSON の台本
- 別名: 石畳の広場、石造りの町、旧市街、ヨーロッパの町、西洋の街角、屋外の広場、温室のある広場、高架橋、cobbled square、cobblestone、old town
- 向く: 古い町の広場で待ち合わせた二人が、出会って立ち話をする場面。夜、町の窓と温室の明かりの中で打ち明け話をする場面。通りを見通して、大きな町に着いたことを見せる画
- 向かない: 路面電車が走る、人が乗る場面（レールだけで電車は来ない）。台本には代わりが無い
- 向かない: 夕焼けの空を見せる場面。夕方も空は灰色で、街灯と窓の灯だけになる。夕空（値 `sunset` を `ahead`）や、噴水と並木のある広場は `stages/stone-town`
- 置き方: 人は手前の石の帯に並ぶ。全景では画面の右から `glasshouse`、`meeting`、`square`、`tower`。`-beside` は隣で、手が届く
- 時刻と天気: 夜は街灯と町の窓と温室に橙の明かりがつく。雨は細い粒が降り、昼より暗くなる
- 撮り方: 全景は `wide`、町の奥行きは `along-the-street`。`meeting` と `square` の2人を1枚の寄りにすると、両端に離れて足元が切れる
- 近い物: 両側に店が並ぶ道を長く歩くなら `stages/steam-street`

温室の前から歩いて来た人が、待っていた人と話す台本。このまま動く。

```json
{ "format": 2, "title": "広場で会う", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } },
    { "id": "ben", "name": "ベン", "person": { "seed": 2, "sex": 1, "age": 32 } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "広場", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "glasshouse", "ben": "meeting-beside" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "shot": "wide" }, { "id": "e2", "do": "walk", "who": "ann", "to": "meeting" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "shot": "at-the-meeting" }, { "id": "e4", "do": "look", "who": "ann", "at": "ben" }, { "id": "e5", "do": "look", "who": "ben", "at": "ann" },
        { "id": "e6", "do": "say", "who": "ann", "text": "お待たせしました。" }] },
      { "id": "b3", "events": [{ "id": "e7", "do": "shot", "on": "ben", "with": "ann", "how": "over-shoulder" }, { "id": "e8", "do": "say", "who": "ben", "text": "私も今、来たところです。" }] }] }] }
```

- 夜にする: 場面の `time` を `night` にする
- 雨にする: 場面に `"weather": "rain"` を足す
- 町の通りを先に見せる: `e1` の `shot` を `along-the-street` にする

<!-- 確かめた版 4-4bd8a0 -->
