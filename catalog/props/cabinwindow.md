# 船室の窓（開くと岸と水が見える両開きの戸）

板張りの船の壁の一部に、木枠の窓と両開きの戸がある。開くと、水の向こうに木と赤い屋根の家と帆船を描いた平らな絵の景色が見える。幅2.4 m、高さ2.1 m。

- 使える所: JSON の台本
- 別名: 船の窓、船室の窓、窓、両開きの窓、開く窓、鎧戸、船の壁、岸の見える窓、流れる景色、港の景色、ガリレオの船、cabin window、ship window、shutters
- 向く: 船の客が窓を両手で開けて岸を見る場面。港に泊まる船と、走っている船を、岸の動きで分けて見せる場面
- 向かない: 人が持ち運ぶ場面（持てない）
- 置き方: `stages/room`（`style` medieval、幅6、奥行き4.5、高さ2.3、窓1つ）の `by-the-window`。開ける人も同じ立ち位置に立つ
- 撮り方: 開ける人は窓の真ん前に立ち、後ろからの寄りでは背中が窓を隠す。開けたら脇へ歩かせてから、膝までの寄りで見せる
- 時間: 戸は1.2秒で開く。`sails` の岸は、そのあとも左へ流れ続ける
- 近い物: 宇宙を見る大きな窓は `props/earthwindow`

| 値 `does` | 姿 |
| --- | --- |
| `moored` | 戸が開くと、岸は止まったまま |
| `sails` | 戸が開くと、岸が左へ流れる |

船の客が窓を開け、脇へよけて岸を見せる台本。

```json
{ "format": 2, "title": "船室の窓を開ける", "seed": 1,
  "stages": {"blue-ship": {"name": "青い敷物の船", "like": "room", "values": {"sun": "none", "style": "medieval", "lamp": "pierced", "wide": 6, "deep": 4.5, "high": 2.3, "ceiling": "flat", "windows": 1, "windowWide": 0.8, "windowHigh": 0.6, "windowLow": 1.1, "wallStuff": "timber-wall", "floorStuff": "dark-floor", "ceilingStuff": "cedar-ceiling", "trimStuff": "walnut", "doorStuff": "walnut", "lamps": 1}}},
  "cast": [{"id": "friend", "name": "船の客", "person": {"seed": 1742, "sex": 1, "age": 41, "costume": "medieval.townsfolk", "blend": "southEuropean"}}],
  "props": [{"id": "window", "name": "船の窓", "prop": "cabinwindow", "values": {"does": "sails"}}],
  "scenes": [{ "id": "s1", "title": "船室の窓を開ける", "stage": "blue-ship", "time": "day", "seen": "as-film",
    "begins": {"at": {"friend": "by-the-window", "window": "by-the-window"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "window", "size": "knees"}, {"id": "e2", "do": "open", "who": "friend", "what": "window"}, {"id": "e3", "do": "say", "who": "friend", "text": "窓を、開けてみよう。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "window", "size": "whole"}, {"id": "e5", "do": "walk", "who": "friend", "to": "floor-middle"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "window", "size": "knees"}, {"id": "e7", "do": "say", "who": "friend", "text": "……岸が、見えるぞ。"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "window", "size": "knees"}, {"id": "e9", "do": "wait", "long": "long"}]} ] }] }
```

- 港に泊まる船にする: `window` の `values` を `{ "does": "moored" }` にする

<!-- 確かめた版 1-26377a -->
