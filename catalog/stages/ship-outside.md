# 海に浮かぶ船の全景（外から）

海の上の一隻を外から見る。初めは黄色い煙突2本と外輪を持つ蒸気船で、値 `kind` で帆船、客船、タンカー、軍艦、漁船に替わる。航行にすると煙と航跡が出る。

- 使える所: JSON の台本
- 別名: 船の外観、船の全景、蒸気船、外輪船、帆船、客船、タンカー、軍艦、漁船、航海、出港、船出、ship exterior、at sea
- 向く: 語り手が船出を語る場面。大きな船が近づいてくる画。船首の先に広がる海と行く手を見せる場面
- 向かない: 甲板や船内で人が演じる場面は `stages/ship-deck` か `stages/ship-bridge`。人はここに立てない
- 置き方: 人も小道具も置かず、語りと見る場所の切り替えで撮る（下の例）
- 撮り方: 全体は `wide`。近づく船は `off-the-stem`、行く手は `way-ahead`、いかりは `hawse`。`over-the-bow` は甲板の先と海だけになる
- 注意: 帆船は `wide` でマストの上が切れる
- 近い物: 漁や渡しの小舟は `props/boat`。舟に二人で座る場面は `stages/boat-seat`

| 値 `kind` | 姿 |
| --- | --- |
| `steamer`、`ocean-steamer`、`cable-steamer` | 外輪と黄色い煙突2本、1本煙突と4本マスト、多くの煙突とマスト |
| `liner`、`tanker` | 窓が何段も並ぶ白い大型客船、赤い船底と黄色いクレーン |
| `iwo-jima`、`cruiser`、`trawler` | ヘリを載せた灰色の艦、砲のある灰色の艦、青緑の小さな漁船 |
| `barque`、`carrack`、`ship-of-the-line` | 白い帯と帆の帆船、木の高い船首楼、黄と黒の舷に砲門の列 |

語り手の言葉に合わせて、陸のそばを進む蒸気船を3つの方向から見せる台本。このまま動く。

```json
{ "format": 2, "title": "海を進む船", "seed": 1,
  "stages": {"at-sea": {"name": "海の上の船", "like": "ship-outside", "values": {"motion": "underway", "shore": "harbour"}}},
  "cast": [{"id": "cap", "name": "語り手", "person": {"seed": 3, "sex": 1, "age": 50, "costume": "work.guard"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "海を進む船", "stage": "at-sea", "time": "day", "seen": "by-rule",
    "begins": {"at": {}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide", "how": "push-in"},
        {"id": "e2", "do": "narrate", "text": "大きな船が、港を出て沖へ向かいます。"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "off-the-stem", "how": "push-in"},
        {"id": "e4", "do": "narrate", "text": "船首が、波を分けて近づいてきます。"}] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "shot": "way-ahead", "how": "push-in"},
        {"id": "e6", "do": "narrate", "text": "行く手には、広い海が続いています。"}] } ] }] }
```

<!-- 確かめた版 1-a8f5ee -->
