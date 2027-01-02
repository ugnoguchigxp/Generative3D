# 工房の小道具を作業から選ぶ

各リンク先に、そのまま使える台本例があります。小道具は `props` の `prop` で選び、形や制作段階は `values` で指定します。例の「製図工」「石工」「画家」は役名です。人物プロフィールの指定は要りません。

| 見せたい場面 | 小道具 | 値と撮り方 |
| --- | --- | --- |
| 図面から幅を写す | [作図コンパス](../catalog/props/draftcompass.md) | 両針は `kind: "dividers"`。比例コンパスは `kind: "proportional"` で、`ratio: 2` なら長い側の針の間隔は短い側の2倍。机の上から両端を映す |
| 橋の図面を説明する | [手稿と定規](../catalog/props/artbox.md) | `kind: "manuscript"`。左の図は `page: "arch"`、右にも橋と鏡文字がある見開きは `page: "notes"` |
| 石を彫る道具を見せる | [石彫ノミ](../catalog/props/arttool.md)・[小槌](../catalog/props/hammer.md) | 尖りノミは `kind: "point"`、歯付きは `"claw"`、平刃は `"flat"`。ノミの刃先は拾う前に寄って撮る。槌を振るときは全身を入れる |
| 彫刻の進み具合を比べる | [彫刻台と胸像](../catalog/props/sculpture.md) | `stage` を角材の `block`、荒彫りの `rough`、完成の `polished` から選ぶ。蝋の習作だけを机に置くときは `stage: "wax", stand: "none"` |
| 紙に素描する | [筆記具](../catalog/props/pen.md) | `like` は木炭が `charcoal`、銀筆が `silverpoint`、赤と黒のチョークが `sanguine` と `blackchalk`。紙を上から接写する |
| 壁に下絵を写す | [壁画](../catalog/props/artpanel.md)・[粉袋と左官ごて](../catalog/props/arttool.md) | 壁は `support: "fresco"`。原寸下絵は `phase: "cartoon"`、転写した点は `phase: "transfer"`。粉袋は `kind: "pounce"`、こては `"trowel"` |
| 板絵を仕上げる | [画架と板絵](../catalog/props/artpanel.md) | `support: "easel"`。同じ風景の白い下地、線描、部分着彩、完成には `phase` の `ground`、`drawing`、`underpaint`、`painted` を使う |
| 色を用意する | [練り板と画材箱](../catalog/props/artbox.md)・[絵筆](../catalog/props/paintbrush.md)・[パレット](../catalog/props/palette.md) | 卵黄と顔料は `kind: "tempera"`、筆洗いと布は `kind: "case"`。練り板の `pigment` と絵筆の `paint` に同じ色名を指定できる |
| 工程名や寸法を掲示する | [文字を載せる板](../catalog/props/board.md) | `kind: "wood", stands: "easel"` で三脚に載せた木の板。表示する文は `words` に入れる |

## 道具と作業結果をつなぐ

たとえば壁画の転写を見せるには、原寸下絵の輪郭に寄り、粉袋を手に取るところを挟み、同じ構図に点が残った壁へ切り替えます。前後の壁は別の小道具として用意し、場面ごとに片方を置きます。

```json
[
  {"id": "outline", "name": "原寸下絵", "prop": "artpanel", "values": {"support": "fresco", "phase": "cartoon"}},
  {"id": "bag", "name": "木炭粉の袋", "prop": "arttool", "values": {"kind": "pounce"}},
  {"id": "dots", "name": "転写した輪郭", "prop": "artpanel", "values": {"support": "fresco", "phase": "transfer"}}
]
```

演者が一度に持てる小道具は1点です。手の動きで描線や削り跡は増えません。コンパスは机に置いて `comeOpen` で開きます。手稿や練り板の上の道具は一式で配置します。
