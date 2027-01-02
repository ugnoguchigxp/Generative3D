# ノートパソコン（開いて机に置く。画面にグラフや文章が映る）

薄い灰色の本体を開いた形で、黒いキーと大きなパッドがあり、画面の上に切り欠きがある。幅は約31 cm（14型）。
画面の絵は値で選び、文字は読めない線になる。今の機械で、自分では動かない。

- 使える所: JSON の台本
- 別名: ノートパソコン、ノートPC、パソコン、コンピューター、端末、画面、会社、研究室、事務所、プログラム画面、laptop、computer、office
- 向く: 会社員が机の脇に立って数字を説明し、画面のグラフを後ろから見せる場面
- 向かない: キーを打つ、手に持って運ぶ場面（打つ動きは無く、持てない）
- 置き方: `stages/room`（`style` を `office`、幅8・奥行き5.4・高さ2.8）。人は `behind-table`、これは `behind-table-beside`
- 撮り方: 向き指定なしの引きや膝上では、蓋の裏しか見えない。画面は後ろ（`back`）から高く（`above`）、物を狙う胸までの寄り
- 撮り方: 後ろから高さを指定せずに寄ると、立っている人の体が画面の右側を隠す
- 時間: 動く所は無い。画面の絵は、場面の間ずっと同じ
- 近い物: `props/discdesk` は床に置く机に載った80年代のコンピューターで、画面はオセロの盤

| 値 `kind` | 姿 |
| --- | --- |
| `slim` | 角の丸い灰色の薄型 |
| `business` | 黒く角ばった仕事用。鍵盤の中に赤い点がある |

| 値 `shows` | 画面 |
| --- | --- |
| `nothing`、`text` | 暗い画面、文字の行 |
| `desk`、`code` | 窓の並ぶ机、色分けしたプログラム |
| `chart`、`notice` | 折れ線と棒のグラフ、時刻表のような行 |
| `view`、`game` | 山と月の風景、ゲーム |

値 `stuff` は色で、`rose-gold` は赤茶、`white-plastic` は白いキー、`graphite` と `black-steel` は黒に近い。
値 `open` は開く角度で、0 は閉じた板、初めは112度。値 `ratio` は画面の縦横比で、`4:3` ほど縦に高い。

会社員がグラフを説明する台本。このまま動く。

```json
{ "format": 2, "title": "グラフを説明する", "seed": 1,
  "stages": {"office":{"name":"会社","like":"room","values":{"wide":8,"deep":5.4,"high":2.8,"style":"office"}}},
  "cast": [{"id":"mina","name":"ミナ","person":{"seed":3,"sex":0,"age":33,"costume":"today.office"}}],
  "props": [{"id":"pc","name":"ノートパソコン","prop":"laptop","values":{"shows":"chart"}}],
  "scenes": [{ "id": "s1", "title": "グラフを説明する", "stage": "office", "time": "day", "seen": "as-film",
    "begins": {"at":{"mina":"behind-table","pc":"behind-table-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"mina","size":"whole","with":"pc"},{"id":"e1-1","do":"say","who":"mina","text":"今月の数字を見ます。"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"pc","size":"chest","from":"back","height":"above"},{"id":"e2-1","do":"wait","long":"long"},{"id":"e2-2","do":"wait","long":"long"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"mina","size":"knees","with":"pc"},{"id":"e3-1","do":"say","who":"mina","text":"右の棒が、伸びています。"}] }] }] }
```

- 仕事用の形にする: `pc` の `values` を `{ "shows": "chart", "kind": "business" }` にする

<!-- 確かめた版 1-249f45 -->
