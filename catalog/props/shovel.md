# シャベルと木の農具（木鍬・木鋤）

初めは木の長い柄の端に短い横木があり、反対の端に黒っぽい鉄の刃が付く。長さは約1.1 mで、大人の腰の高さほど。
掘る人が刃を土に突き、土を放る。面の平らな簡素な絵柄で、時代は選ばない。

- 使える所: JSON の台本
- 別名: 木鍬、木鋤、くわ、すき、弥生の農具、シャベル、ショベル、スコップ、円匙、鋤、穴掘り道具、土掘り道具、道具、農具、畑、庭、工事現場、発掘現場、shovel、spade、dig
- 向く: 農夫が山道を掘り、シャベルを置いて知らせる場面。宝探しで掘った穴から、埋めてあった槌を拾い上げる場面
- 向かない: 雪かきや、砂をすくって運ぶ場面。シャベルでできる動きは `props/dughole` を掘ることだけ
- 置き方: `stages/mountain-trail` で、掘る人と穴を `trail-end` に置き、シャベルは初めから人に持たせる
- 撮り方: 掘る間は横（`side`）からの全身。刃が土に入る所と土の山が見える。置く姿は、穴と人を狙う全身
- 時間: 掘るのは約7.5秒。掘り終えると両手で横に持って残り、置くまで離さない
- 注意: 掘り終えた人が横を向いたままだと、柄が手前を向き、シャベルがほとんど見えない

| 値 `blade` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `iron` | シャベル | スコップ、鉄の鋤 | 柄の端に横木、先にくぼみのある鉄の刃が付く |
| `kuwa` | 木鍬 | 木の鍬、くわ、弥生の農具、hoe | 畑を耕す鍬。長い木の柄から幅広い木の刃が斜めに突き出す |
| `suki` | 木鋤 | 木の鋤、すき、木製のスコップ、spade | 土を掘る鋤。柄の延長に平たい木の刃が付く |

`wide` で刃幅を変えられる。木の農具は弥生の村を想定した造形。

農夫が山道に穴を掘り、シャベルを置いて話す台本。このまま動く。

```json
{ "format": 2, "title": "山道に穴を掘る", "seed": 1,
  "cast": [{"id":"goro","name":"五郎","person":{"seed":7,"sex":1,"age":34,"costume":"oldJapan.farmer"}}],
  "props": [{"id":"spade","name":"シャベル","prop":"shovel"},
    {"id":"hole","name":"掘る場所","prop":"dughole"}],
  "scenes": [{ "id": "s1", "title": "山道に穴を掘る", "stage": "mountain-trail", "time": "day", "seen": "as-film",
    "begins": {"at":{"goro":"trail-end","spade":"goro","hole":"trail-end"},"faces":{"goro":"hole"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"goro","size":"whole","from":"side"},{"id":"e1-1","do":"use","who":"goro","what":"spade","how":"dig","on":"hole"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"goro","size":"whole","with":"hole"},{"id":"e2-1","do":"putDown","who":"goro","what":"spade"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"goro","size":"whole","with":"hole"},{"id":"e3-1","do":"say","who":"goro","text":"よし、穴が掘れたぞ。"}] }] }] }
```

- くるみの柄にする: `spade` に `"values": { "wood": "walnut" }` を足す

<!-- 確かめた版 2-9e6abd -->
