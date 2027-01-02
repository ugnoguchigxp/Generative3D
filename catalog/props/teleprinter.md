# 長い紙に文字を打ち出す通信機（テレタイプ）

緑の台に灰色の機械が載り、丸いキーが並ぶ。上の紙の巻きから長い紙が客の側へ垂れ、短い線の列が文字のように見える（読めない）。
高さは約1.03 m。チューリングの「まねっこゲーム」の話の、昔の機械。

- 使える所: JSON の台本
- 別名: テレタイプ、テレプリンター、印字電信機、電信機、通信機、タイプライター、文字を打つ機械、印刷する機械、機械との会話、人工知能、チューリングテスト、模倣ゲーム、teleprinter、teletype
- 向く: 質問した人が、相手からの返事が紙で届くのを読む場面
- 向かない: キーを打つ、紙が送り出される動きを見せる場面（置いてあるだけで動かない）
- 置き方: `stages/room`（机を無し（値 table を none）、幅9.4・奥行き7・高さ3.6）の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 人と一緒の全身で両方が入る。物を狙う胸までの寄りで紙の線が大きく映る。キーは紙の反対側にある
- 近い物: `props/squaretape` は、ますめの紙の上を機械が動く、計算のしくみの図

人が、機械から届いた返事を見る台本。このまま動く。

```json
{ "format": 2, "title": "返事を打ち出す機械", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 9.4, "deep": 7, "high": 3.6}}},
  "cast": [{"id": "ann", "name": "博士", "person": {"seed": 5, "sex": 1, "age": 40, "costume": "gaslight"}}],
  "props": [{"id": "it", "name": "文字を送る機械", "prop": "teleprinter"}],
  "scenes": [{ "id": "s1", "title": "返事を打ち出す機械", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "it": "floor-middle"}, "faces": {"ann": "it"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "返事が、紙で届いた。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-2efb63 -->
