# 北欧神話の小道具を台本で使う

[北欧神話の人物](../scripts/people/README.md#北欧神話)と[衣装](../catalog/people/worlds/asgard.md)に合わせる神具、宴や鍛冶の道具を、台本の登録名18件から選ぶ。例えばフレイの剣は、片手で振るなら `blade`、両手に載せて授けるなら `sword` を使う。

## 名前や使い方から探す

神具の一覧は「北欧神話の神具」で[全文検索](catalog.md#sqlite-で部品を探す)できる。名前が分からないときは、どんな場面を撮りたいかで探す。

```sh
bun scripts/search.ts text "北欧神話の神具" --limit 12
bun scripts/search.ts find "イズンの小箱" "両手で授けるフレイの剣"
bun scripts/search.ts vector "見張りが角笛を吹いて仲間に合図する"
```

## 神具

`props` の各項目で `prop` と `values` を指定する。場面の最初から持たせるには、`begins.at` で小道具の置き場に人の ID を書く。装身具はここで着用する。寸法の単位は m。登録名のリンクから各小道具の説明と使い方を開ける。

| 神具 | 登録名と値 | 見せ方 |
| --- | --- | --- |
| [オーディンのグングニルと台本例](gungnir.md) | [spear](../catalog/props/spear.md) `{"blade":"gungnir","long":2.2}` | 立てた全体は `far` で撮る。`ready` で構えたときや `slash` で振り下ろしたときは、横から全身を撮ると穂先の隻眼と双翼が見える |
| トールのミョルニル | [hammer](../catalog/props/hammer.md) `{"shape":"mjolnir","head":0.21,"long":0.38}` | 頭に金帯、柄に革紐。振り下ろす `swing` は全身で撮る |
| オーディンのドラウプニル | [bracelet](../catalog/props/bracelet.md) `{"kind":"draupnir","stuff":"gold","thick":0.011}` | 左手首に着ける。顔の近くに上げると二重のねじりが見やすい |
| ヘイムダルのギャラルホルン | [gjallarhorn](../catalog/props/gjallarhorn.md) | `blow` で細い口を唇に当てる。横から膝までの寄りで広い口も入る。音は付かない |
| フレイヤのブリーシンガメン | [necklace](../catalog/props/necklace.md) | 衣装の `wear.necklace` は `none`。小道具を `take-off` で外し、`put-on` で相手に着ける |
| イズンの黄金のリンゴ | [apple](../catalog/props/apple.md) `{"skin":"gold"}` | 箱から取り出して `eat` でかじる。軸と白い果肉は元のまま |
| フレイの剣 | [blade](../catalog/props/blade.md) `{"blade":"straight","hilt":"freyr","metal":"gold"}` | 鍔の両端が前へ反る。贈る場面では [sword](../catalog/props/sword.md) に同じ値と `"sheath":"none"` を指定し両手に載せる |

## 宴・鍛冶・伝承の場面

| 用途 | 使う物と値 |
| --- | --- |
| 乾杯と飲む動作 | [drinking-horn](../catalog/props/drinking-horn.md) の `toast`、`drink`。角杯の中は空 |
| 酒樽、木の大皿 | [barrel](../catalog/props/barrel.md) `{"belly":0.2,"hoops":"iron","wood":"oak"}` はふた付き。[plate](../catalog/props/plate.md) `{"wide":0.32,"stuff":"walnut"}` は空の皿 |
| 蜜酒の大釜と柄杓 | [cauldron](../catalog/props/cauldron.md) を `full` にすると茶色の液面。柄杓は [saho](../catalog/props/saho.md) `{"kind":"hishaku"}`。液体をすくって移す動きは無い |
| ルーンの石板、木札 | [rune-tablet](../catalog/props/rune-tablet.md) を `show` で掲げる。木札は `{"stuff":"walnut","ink":"gold"}`。文字列は見本の6字で固定 |
| 鍛冶場 | [smith-forge](../catalog/props/smith-forge.md) は石炉とふいごを並べる。`kind` で `hearth` と `bellows` に分けられる。静止した道具で、鉄を打つときは [smithanvil](../catalog/props/smithanvil.md) を使う |
| 宝箱 | [chest](../catalog/props/chest.md) `{"kind":"treasure","wide":0.31,"deep":0.22,"high":0.18,"thick":0.009}`。リンゴの置き場を箱の ID にし、`open` の次に `pickUp` |
| ヤドリギの枝 | [staff](../catalog/props/staff.md) `{"like":"mistletoe","long":0.52,"thick":0.018}`。白い実と対の葉が付く。両手で手渡す |

部屋で鉄を打つときは、鍛冶師を `floor-middle`、金床を `floor-middle-beside` に置く。`begins.faces` で鍛冶師を金床に向ける。金床の `comeOpen` と同じ拍で鍛冶師に `gesture` を指定し、`how` に `handle`、`to` に金床の ID を書く。次の拍も打ち続けるなら、そこにも `handle` を書く。

槍の飛翔、槌の帰還、腕輪の増殖、剣が自分で戦う動きは含まない。

## イズンが小箱から黄金のリンゴを取り出す台本

`begins.at` でリンゴの置き場を箱の ID にする。蓋を開けた次の拍で箱を真上から撮ると、黄金の皮と短い軸が見える。拾うときは人物の全身に戻し、かじるときに胸まで寄る。配役は `asgard.court` を着せた例。

```json
{
  "format": 2, "title": "黄金のリンゴ", "seed": 3,
  "cast": [{"id":"idun","name":"イズン","person":{"seed":1695163064,"sex":-1,"age":25,"costume":"asgard.court"}}],
  "props": [
    {"id":"fruit","prop":"apple","name":"黄金のリンゴ","values":{"skin":"gold"}},
    {"id":"box","prop":"chest","name":"小箱","values":{"kind":"treasure","wide":0.31,"deep":0.22,"high":0.18,"thick":0.009}}
  ],
  "scenes": [{
    "id": "s1", "title": "黄金のリンゴ", "stage": "stone-town", "time": "day", "seen": "as-film",
    "begins": {"at":{"idun":"centre","fruit":"box","box":"centre"}},
    "beats": [
      {"id":"b1","events":[{"id":"e1","do":"shot","on":"idun","size":"whole","with":"box"},{"id":"e2","do":"open","who":"idun","what":"box"}]},
      {"id":"b2","events":[{"id":"e3","do":"shot","on":"box","size":"close","height":"above"},{"id":"e4","do":"wait","long":"long"}]},
      {"id":"b3","events":[{"id":"e5","do":"shot","on":"idun","size":"whole","with":"box"},{"id":"e6","do":"pickUp","who":"idun","what":"fruit"}]},
      {"id":"b4","events":[{"id":"e7","do":"shot","on":"idun","size":"chest"},{"id":"e8","do":"use","who":"idun","what":"fruit","how":"eat"}]}
    ]
  }]
}
```
