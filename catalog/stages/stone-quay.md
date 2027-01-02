# 石造りの古い家並みがある、海ぎわの港の岸壁

淡い色の切石を敷いた岸壁が、そのまま海に落ちる。画面の左には石の家と店が湾に沿って並び、奥は緑の丘と水平線まで開けた海。縁にはベンチ、ガス灯の形の街灯、低い杭が立つ。西洋風の架空の港町で、面の平らな明るい絵柄。

- 使える所: JSON の台本
- 別名: 波止場、埠頭、港町、船着き場、海辺の遊歩道、湾、古い港、夜の港、ウォーターフロント、quay、wharf、harbour、pier
- 向く: 港町で二人が水ぎわに立ち、夕日の海を背に別れや出発を話す。海の見えるベンチに二人で腰かけて打ち明ける。夜の灯のともる岸壁で人を待つ
- 向かない: 船の上で話す場面は `stages/ship-deck`、着いた船や出る船は `stages/ship-outside`（どちらも値 `shore` を `harbour` に）。手漕ぎ舟は `stages/boat-seat`
- 置き方: 人は手前の石畳に立つ。`left` は家の側、`right` は海の開けた側、`by-the-water` は水ぎわ、`bench` はベンチの前
- 時刻と天気: 夜は窓に橙、街灯に淡い黄色の明かりがつき、海は暗くなる。雨は灰色の空になり、石畳がぬれて光る
- 撮り方: 二人の全体は `wide`。水ぎわは `at-the-water`、ベンチは `at-the-bench`。左右の端の人は `medium` に入らない。家の側を向く肩越しは海が映らない
- 近い物: 白い家と木の広場の奥に海がある `stages/seaside-town`。こちらは足元の縁がすぐ海

| 値 | 姿 |
| --- | --- |
| `town`: `timber`、`machiya` | 木組みの家、日本の町家 |
| `town`: `offices`、`none` | 灰色のビル、家が無く木の丘 |
| `beyond`: `mountains`、`city` | 海の向こうに山。遠くにビルの町 |
| `lamp`: `stone`、`modern` | 石灯籠。今の街路灯 |

岸壁で待つ人のところへ、もう一人が歩いて来て話す台本。このまま動く。

```json
{ "format": 2, "title": "港で会う", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } },
    { "id": "ben", "name": "ベン", "person": { "seed": 2, "sex": 1, "age": 32 } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "岸壁", "stage": "stone-quay", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "left", "ben": "by-the-water" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "shot": "wide" }, { "id": "e2", "do": "walk", "who": "ann", "to": "by-the-water-beside" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "shot": "at-the-water" }, { "id": "e4", "do": "look", "who": "ann", "at": "ben" }, { "id": "e5", "do": "look", "who": "ben", "at": "ann" },
        { "id": "e6", "do": "say", "who": "ann", "text": "船は、夕方に出るの。" }] },
      { "id": "b3", "events": [{ "id": "e7", "do": "shot", "on": "ben", "with": "ann", "how": "over-shoulder" }, { "id": "e8", "do": "say", "who": "ben", "text": "ここで見送るよ。" }] }] }] }
```

- 夜にする: 場面の `time` を `night` にする
- 雨にする: 場面に `"weather": "rain"` を足す
- 夕日を海に沈める: 台本に `"stages": { "port": { "name": "港", "like": "stone-quay", "values": { "sunset": "ahead" } } }` を足し、場面の `stage` を `port`、`time` を `evening` にする

<!-- 確かめた版 2-76f95f -->
