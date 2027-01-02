# 大きな船が横づけする長い桟橋（屋根の小屋と綱のある埠頭）

杭の上に長い板の道が伸び、灰色の屋根の小屋、街灯、積み荷、陸へ渡る橋、船をつなぐ綱が付く。
長さは200 mほどで、幅336 mの全体は船と陸への橋を含む大きさ。特定の港の写しではなく、作り物の桟橋。

- 使える所: JSON の台本
- 別名: 桟橋、埠頭、ふ頭、波止場、岸壁、船着き場、港、軍港、横づけ、接岸、入港、帰港、着岸、pier、jetty、wharf、quay、dock、harbour
- 向く: 大きな船が港に着いて、桟橋に横づけされた姿を外から見せる場面
- 向かない: 人が上を歩く桟橋の場面。`stages/ship-outside` には人が立てない
- 置き方: `stages/ship-outside`（値 kind を iwo-jima）の `alongside`。右舷の横に付き、足もとは水面の1 m下
- 撮り方: `quay` の見る位置と引きで、船と桟橋が入る
- 注意: とても大きい。12×10 mの部屋と石の町の広場では、桟橋が映らなかった
- 近い物: 船がヘリを載せた模型で桟橋に着く図は `props/coastship`

大きな船が桟橋に横づけされた姿を見せる台本。このまま動く。

```json
{ "format": 2, "title": "桟橋の船", "seed": 1,
  "stages": {"port":{"name":"港の船","like":"ship-outside","values":{"kind":"iwo-jima","motion":"moored","shore":"harbour"}}},
  "cast": [],
  "props": [{"id":"pier","name":"桟橋","prop":"longpier"}],
  "scenes": [{ "id": "s1", "title": "桟橋の船", "stage": "port", "time": "day", "seen": "by-rule",
    "begins": {"at":{"pier":"alongside"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","shot":"quay","how":"push-in"},
        {"id":"e2","do":"narrate","text":"船は、桟橋に着きました。"},
        {"id":"e3","do":"wait","long":"short"} ] },
      { "id": "b2", "events": [
        {"id":"e4","do":"shot","shot":"wide"},
        {"id":"e5","do":"narrate","text":"長い旅が、終わります。"},
        {"id":"e6","do":"wait","long":"short"} ] } ] }] }
```

<!-- 確かめた版 1-feb783 -->
