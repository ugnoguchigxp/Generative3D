# 印象派とその周辺の画家の衣装・髪型・装飾品

19世紀後半のフランスを中心に、画家の肖像を手がかりにした舞台衣装。麦わら帽子をかぶった戸外制作の服、絵の具の付いた上っ張り、画家の外出着がある。仕事着や色の組み合わせには創作を含む。

- 使える所: JSON の台本
- 別名: 印象派、印象主義、ポスト印象派、フランスの画家、ゴッホ、モネ、マネ、モリゾ、カサット、ルノワール、ドガ、ピサロ、セザンヌ、スミレの胸飾り、画家の仕事着、アトリエ、戸外制作、麦わら帽子、ベレー帽、羽根帽子、蝶ネクタイ、巻き毛、白ひげ、Impressionism、painter
- 向く: アトリエを出た画家が広場で人を待つ場面。戸外制作に向かう画家が麦わら帽子をかぶって立つ場面
- 向かない: 衣装だけで画家の顔までそろえること。顔と髪を保ったまま着替えるには[人物台帳](../../../scripts/people/README.md#印象派の衣装)から画家を選ぶ
- 置き方: 例では石畳の広場 `stages/stone-town` の `centre` に一人立たせる
- 撮り方: 全身で上っ張りの丈と靴を見せる。胸まで寄ると裾は切れ、襟と前ボタンがよく見える
- 近い物: イタリアの工房で腰に短い前掛けを着ける職人には `renaissance.workshop`。宮廷で袖口を飾った上着を着る人には `baroque.courtier`

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `impressionism.pleinAir` | 印象派の戸外制作の服 | 写生、野外制作、plein air | つばの広い麦わら帽子にシャツと長ズボン、または長いスカート |
| `impressionism.atelier` | 印象派のアトリエの仕事着 | 画家の上っ張り、スモック、artist smock | ゆったりした上衣の袖をまくり、腰のポケットに絵の具の跡が付く |
| `impressionism.salon` | 印象派の画家の外出着 | 展覧会、サロン、よそ行き | ベストの上に上着を羽織るか、肩がふくらんだドレスを着る |
| `impressionism.vanGogh` | ゴッホの麦わら帽子と青い上着 | ファン・ゴッホ、赤ひげ、Van Gogh | 黄土色の広いつばの下に赤褐色のひげ、青い背広 |
| `impressionism.monet` | モネの黒いベレー帽と長いひげ | クロード・モネ、Claude Monet | 横に傾いた黒い帽子と灰色のひげ、濃紺の上着 |
| `impressionism.manet` | マネのシルクハットと茶の背広 | エドゥアール・マネ、Édouard Manet | 背の高い黒い帽子、茶の巻き毛とひげ、黒い蝶ネクタイ |
| `impressionism.morisot` | モリゾの黒いドレスとスミレの胸飾り | ベルト・モリゾ、Berthe Morisot | 黒い羽根帽子の下に巻き毛、白い襟の下に紫の花 |
| `impressionism.cassatt` | カサットの羽根帽子と真珠の首飾り | メアリー・カサット、Mary Cassatt | 銀髪をまとめ、紫がかったドレスにショールを掛ける |
| `impressionism.renoir` | ルノワールの七三分けと蝶ネクタイ | ルノアール、Renoir | 茶色の髪とひげ、灰色のフロックコート |
| `impressionism.degas` | 若いドガの口ひげと黒いフロックコート | エドガー・ドガ、Edgar Degas | 後ろへ流した波打つ髪と口ひげ、白いシャツに黒い蝶ネクタイ |
| `impressionism.pissarro` | ピサロの白い巻き毛と胸までの白ひげ | カミーユ・ピサロ、Camille Pissarro | 額が広く、長い白ひげが茶の上着にかかる |
| `impressionism.cezanne` | セザンヌの両脇に広がる髪と黒ひげ | ポール・セザンヌ、Paul Cézanne | 頭頂が出て耳の周りに黒い巻き毛が残り、緑がかった背広を着る |

アトリエの仕事着で広場に立つ画家を、全身と胸元の順に映す。

```json
{ "format": 2, "title": "アトリエを出た画家", "seed": 1,
  "cast": [{ "id": "actor", "name": "画家", "person": { "seed": 5, "costume": "impressionism.atelier" } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "広場で待つ", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "actor": "centre" } },
    "beats": [
      { "id": "s1b0", "events": [{ "id": "s1b0e0", "do": "shot", "on": "actor", "size": "whole" }, { "id": "s1b0e1", "do": "wait", "long": "long" }] },
      { "id": "s1b1", "events": [{ "id": "s1b1e0", "do": "shot", "on": "actor", "size": "chest" }, { "id": "s1b1e1", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 a52d45 -->
