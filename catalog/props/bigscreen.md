# 大きな薄型画面（会議用のモニター、大型テレビ、案内板）

黒い細枠の大きな画面が、2本の黒い柱と車輪の付いた台に立ち、柱の間に棚がある。
初めは65インチで、山と月の風景が映る。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 大画面、大型モニター、大型テレビ、会議室のモニター、電子掲示板、デジタルサイネージ、液晶パネル、発車案内、television、TV、large display
- 向く: 会議や授業で、グラフを映した画面のそばに立って、人が説明する場面
- 向かない: 映る中身が変わる場面（絵は止まったまま、好きな文字は書けない）。机に置く画面は `props/laptop`
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。人は `floor-middle-beside`
- 値: `inches`（32〜85）、`turned`（`level` 横・`upright` 縦）、`up`（床から画面の下まで、0.3〜1.8 m）、`stuff` は枠と台の色
- 撮り方: 画面だけを撮ると真正面から映り、人といっしょに撮ると斜めになる。胸までの寄りは画面の上が切れる
- 近い物: 馬や車の写真を映す画面は `props/photo`、ロケットの中継を映す大画面は `props/launchscreen`

| 値 | 姿 |
| --- | --- |
| `stands` が `wheels`（初め） | 車輪の付いた2本柱の台と棚 |
| `stands` が `feet` | 短い2本の脚だけの、テレビの形。床に置くと画面は床のすぐ上 |
| `stands` が `plinth` | 重い板の台と2本の柱 |
| `shows` | `view` 風景（初め）・`chart` グラフ・`text` 文章・`desk` 机の窓・`code` プログラム・`game` ゲーム・`notice` 時刻表・`nothing` 消灯 |

会議室で、グラフの画面のそばで人が話す台本。このまま動く。

```json
{ "format": 2, "title": "大きな画面の発表", "seed": 1,
  "stages": {"hall": {"name": "会議室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "screen", "name": "大画面", "prop": "bigscreen", "values": {"shows": "chart"}}],
  "scenes": [{ "id": "s1", "title": "大きな画面の発表", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "screen": "floor-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "screen", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "こちらのグラフをご覧ください。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "screen", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-7eb870 -->
