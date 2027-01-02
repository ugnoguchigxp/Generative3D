# 止めてある車（乗用車・トラック・バス・昔の車）

実物大の車を一台、止めて置く。値 `kind` で車種、`paint` で色を選び、初めは白いセダン。実車を簡略にした形で、今の車と昔の車がある。

- 使える所: JSON の台本
- 別名: 車、自動車、乗用車、駐車、セダン、スポーツカー、ハッチバック、ワゴン、SUV、ワンボックス、ミニバン、ピックアップ、トラック、ダンプカー、配送車、バス、スクールバス、ジープ、ビートル、T型フォード、トヨダAA型、car、truck、bus
- 向く: 町の広場や通りに車やバスが止まっていて、そばの人が話す場面
- 向かない: 走る、乗り降りする、扉を開ける場面。置くだけ。運転席の人は `props/drivingseat`
- 向かない: 手に持つ小さな車は `props/toy` の木の車、鉄道車両は `props/train-model`
- 置き方: 屋外の `stages/stone-town` の `centre` に置き、人は `left`
- 置き方: 部屋に置くなら幅12・奥行き10・高さ4 m の `stages/room`。バスは壁いっぱいになる
- 撮り方: 車だけは全身の寄り。横から（`side`）で輪郭が出る。人と一緒なら引き
- 注意: 実車を簡略にした形で、細部は実物と違う
- 近い物: 今の実在の車種を名前で選ぶなら `algorithms/car/index`（作品の JSON だけ）

`paint` は `white`（初め）、`silver`、`graphite`、`black`、`navy`、`moss`、`wine`、`sand`、`sky`、`yellow`、`cream`。

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `sedan`（初め） | セダン | 乗用車、普通車、4ドアの車、sedan | 前後に箱のある4ドアの乗用車 |
| `sports` | スポーツカー | クーペ、速い車、sports car | 車高の低い2ドアの車 |
| `hatch` | ハッチバック | 小型車、コンパクトカー、hatchback | 後ろの短い小型の乗用車 |
| `wagon` | ワゴン | ステーションワゴン、station wagon | 屋根が後ろまで伸びた乗用車 |
| `offroad` | 四輪駆動車 | SUV、オフロード車、四駆、4WD | 角張った、車高の高い車 |
| `van` | ミニバン | ワンボックス、バン、minivan | 屋根の高い箱形の車 |
| `pickup` | ピックアップトラック | ピックアップ、荷台付きの車、pickup truck | 座席の後ろに、囲いの低い荷台がある車 |
| `truck` | トラック | 貨物車、箱トラック、配送トラック、truck | 運転台の後ろに箱形の荷台を載せた車。長さ約6 m |
| `dump` | ダンプカー | ダンプトラック、ダンプ、工事の車、dump truck | 傾けて土を下ろす荷台のある大型車。長さ約8 m |
| `delivery-truck` | 昔の配達車 | 昔の配送車、パネルバン、クラシックカー、delivery truck | 丸い泥よけの前と、箱形の荷室の車 |
| `bus` | 路線バス | バス、市バス、乗合バス、city bus | 窓の並んだ大きな箱形のバス。長さ約10.4 m |
| `school-bus` | スクールバス | バス、通学バス、school bus | 前に長い鼻のある黄色いバス。長さ約10.7 m |
| `jeep` | ジープ | 軍用車、軍用ジープ、jeep | 四角い車体に幌を掛けた、小型の四輪駆動車 |
| `beetle` | ビートル | フォルクスワーゲン、カブトムシ、丸い小型車、beetle | 屋根も泥よけも丸い小型車 |
| `model-t` | T型フォード | フォードT型、クラシックカー、昔の車、Model T | 幌と細い車輪の、背の高い昔の車 |
| `toyoda-aa` | トヨダ AA型 | トヨダAA型、トヨタAA型、クラシックカー、昔の車 | 丸い泥よけと流線形の屋根の、昔の乗用車 |

町の広場に紺のセダンを止め、そばの人が話す台本。このまま動く。

```json
{ "format": 2, "title": "広場に止まった車", "seed": 1,
  "stages": {"town": {"name": "町の広場", "like": "stone-town", "values": {"floor": "asphalt"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "セダン", "prop": "car", "values": {"paint": "navy"}}],
  "scenes": [{ "id": "s1", "title": "広場に止まった車", "stage": "town", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "left", "it": "centre"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "whole", "from": "side"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "far", "with": "it"}, {"id": "e6", "do": "say", "who": "ann", "text": "車はここに止めてあります。"}]} ] }] }
```

- バスにする: `it` の `values` の `kind` を `"bus"` にする

<!-- 確かめた版 1-eb21f8 -->
