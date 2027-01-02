# 値から屋外の広場を組む（広場、通り、石段、岸壁、公園、川、池、中庭）

型を1つ選び、そのまわりに立つ家並み、木、街灯、ベンチ、噴水や橋を値で組む。型が立つ場所と道を決め、値で国や時代の雰囲気を替える。家の壁や瓦まで形にした、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 屋外の広場、町並み、屋外の舞台装置、町を作る、街の景色、ジオラマ、家並み、outdoor grounds、town scenery、streetscape
- 向く: 作品で町や水辺の模型を丸ごと置き、上から全体を見せる画。型の違う町を並べて比べる解説
- 向かない: 台本で人が立つ広場は `stages/stone-town`、`stages/mud-village`、`stages/log-yard`、`stages/seaside-town`、`stages/festival-square`
- 向かない: 通りは `stages/shopping-street` と `stages/frontier-street`。石段は `stages/front-steps`、岸壁は `stages/stone-quay`
- 向かない: 公園と野の道は `stages/city-park`、`stages/farmland`。池は `stages/lily-pond`、`stages/forest-pond`
- 向かない: 橋の架かる川は `stages/stone-bridge`、`stages/edo-canal`、`stages/water-town`
- 向かない: 跳ね橋の水路は `stages/bascule-bridge` と `stages/dutch-canal`。中庭とテントは `stages/apartment-court`、`stages/canvas-tent`
- 置き方: x が左右、+z が手前で、地面は y = 0。岸壁と川の型は石垣と水が地面より下にあるので、3.5 m 持ち上げる
- 値: `town`（家の作り）、`houses`（家が立つ側）、`floors` は1〜12、`centre`（真ん中の物）、`trees` と `tree`、`beyond`（遠くの景色）
- 水辺の値: `water`（幅）、`bridge`、`bank`、`boats`。川と池の型だけに効く
- 絵の注意: 例の地面は一色で、道の塗り分けや雨と雪は描かない。表の見た目は、台本の舞台の値から遠くの景色を除いた姿

| `layout` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `square` | 広場 | 町の広場、中央広場、村の広場、town square | 三方を家が囲んで手前が開き、真ん中に噴水、左右に木が並ぶ |
| `street` | 通り | 商店街、並木通り、歩行者の通り、street | 両側に家が並び、街路樹のある道が奥へまっすぐ延びる |
| `main-street` | 大通り | 西部の町の大通り、開拓の町、ウエスタンの通り、main street | 看板壁の木の家と板の歩道が両側に並ぶ広い土の道。突き当たりに教会 |
| `steps` | 石段の広場 | 階段のある町、テラス、高台の家、front steps | 幅の広い石段が手前にあり、上の平らな所を家が囲む |
| `quay` | 岸壁 | 波止場、港町、船着き場、quay | 石を敷いた岸が右奥で水に落ち、両側に家が立つ |
| `park` | 公園 | 町の公園、緑地、遊歩道、park | 家が無く、木立の下にベンチと街灯がある |
| `river` | 川と橋 | 運河、水路、堀、橋のある町、canal | 水路が手前から奥へ通り、左右の岸をアーチの橋が結ぶ |
| `pond` | 池のほとり | 池、沼、庭の池、桟橋、pond | 木に囲まれた池に、橋と桟橋と小舟がある |
| `court` | 中庭 | 裏庭、集合住宅、共同住宅、courtyard | 四方を何階もある家が囲み、奥の隅に小屋がある |
| `tent` | テントの立つ庭 | テント、天幕、見世物小屋、marquee | 庭の真ん中に帆布の大きなテントが立ち、奥に家が並ぶ |

`works/<作品名>/` に置くファイル。泉のある石の町の広場を組む。地面は広場のまわりだけを切り出し、木は街路樹の形で立てる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/grounds": ["planned", "landOf"],
		"../../src/stages/grounds/town": ["townOf"],
		"../../src/stages/open-built": ["groundGeometries"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"],
		"../../src/parts/trees/street": ["streetTrees"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plan": { "$": ["planned", "square", { "town": "stone", "centre": "fountain", "beyond": "none", "benches": 3, "planters": 4, "tables": 2 }, 7] } } },
				{ "let": { "land": { "$": ["landOf", "=plan"] } } },
				{ "let": { "town": { "$": ["townOf", "=plan", "=land"] }, "ground": { "$": ["groundGeometries", "=plan", "=land"] } } },
				{ "let": { "whole": "=new T.Group()", "look": "=landmarkMaterial()", "at": "=ground.near.attributes.position.array" } },
				{ "note": "地面は遠くまであるので、広場のまわりの三角だけを残す" },
				{ "let": { "near": "=Array.from(ground.near.index.array).filter((_, i, all) => Math.abs(at[3 * all[i - i % 3]]) < 20 && Math.abs(at[3 * all[i - i % 3] + 2]) < 22)" } },
				["ground.near.setIndex", "=near"],
				["whole.add", "=new T.Mesh(ground.near, new T.MeshStandardMaterial({ color: '#a29c90', roughness: 1 }))"],
				["whole.add", "=new T.Mesh(builtGeometry(town.town), look)"],
				["whole.add", { "$": ["streetTrees", "=plan.trees.map((t) => ({ kind: 'shade', x: t.x, y: land.at(t.x, t.z), z: t.z, height: t.tall, turn: t.turn }))"] }],
				{ "note": "描く側の床と重ならないように、少し持ち上げる" },
				{ "set": { "whole.position.y": 0.05 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"town": "stone"` を `"town": "machiya"` にすると、灰色の瓦屋根の町家が広場を囲む。
- `"centre": "fountain"` を `"centre": "clock"` にすると、真ん中の噴水が時計の柱になる。
- `"square", {` を `"street", {` にすると、両側に家が並ぶ奥へ長い通りになる。

<!-- 確かめた版 dcf209 -->
