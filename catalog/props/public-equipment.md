# 街や施設の設備（自動販売機・郵便ポスト・消火器・担架）

町や病院に置いてある設備を一つ置く。値 `kind` で選び、初めは飲み物の並んだ自動販売機（高さ約1.8 m）。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 自動販売機、自販機、郵便ポスト、ポスト、消火器、担架、ストレッチャー、公共設備、街角、vending machine、postbox、mailbox、fire extinguisher、stretcher
- 向く: 商店街の自動販売機やポストのそばで、人が話す場面
- 向かない: 買う、投函する、消火する、患者を乗せて運ぶ場面。置くだけで、だれも使えない
- 向かない: 患者を寝かせて見せる寝台は `props/sickbed`
- 置き方: `stages/shopping-street` の `mid-street` に置き、人は `mid-street-beside`
- 撮り方: 全身の寄りで全体が入る。人と一緒に撮ると大きさが伝わる

| `kind` | 姿 |
| --- | --- |
| `vending-machine`（初め） | 自動販売機。飲み物の見本が並ぶ灰色の機械 |
| `postbox` | 郵便ポスト。丸い筒形の古い赤茶のポスト |
| `fire-extinguisher` | 消火器。赤い消火器が灰色の収納箱に入る。高さ約0.9 m |
| `stretcher` | 担架・ストレッチャー。枕と手すり、点滴の棒がある車輪付きの寝台 |

商店街に自動販売機があり、そばの人が話す台本。このまま動く。

```json
{ "format": 2, "title": "商店街の自動販売機", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "自動販売機", "prop": "public-equipment"}],
  "scenes": [{ "id": "s1", "title": "商店街の自動販売機", "stage": "shopping-street", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "mid-street-beside", "it": "mid-street"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e4", "do": "say", "who": "ann", "text": "自動販売機があります。"}]} ] }] }
```

<!-- 確かめた版 1-28040f -->
