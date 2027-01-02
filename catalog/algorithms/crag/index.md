# 岩壁と大岩（崖、海食柱、岩の腕、柱状節理の4種の形）

割れ目で大小の塊に分かれ、出たり引っこんだりする裸の大岩を組む。足元の線に沿う崖、1本で立つ岩の柱、空中を渡る岩のアーチ、六角の柱が並ぶ材木岩を、同じ地面に好きな大きさで置ける。塊の面に斑や縞が出る、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 岩壁、崖、断崖、絶壁、岩肌、岩場、岩山の壁、大岩、奇岩、cliff、rock wall、crag
- 向く: 谷や海辺の崖、海に立つ岩の柱、天然の岩のアーチを、引きで見せる画。岩の地形の違いを並べて比べる画
- 向かない: 地面に置く一抱えの岩や小石は `algorithms/rock/index`、数 km の山は `algorithms/mountain/index`
- 置き方: `crag` で空の箱を作り、形を足して `meshOf` で1つにする。場所は m のまま渡し、地面に埋める分は `low` を 0 より下げる
- 崖の向き: `wall` と `columns` は、足元の線を進む左側が表。右側を表にするときは、最後の引数を `true` にする
- 作り方の癖: `wall`、`stack`、`limb` は、返った物を whole に渡さないと何も出来ない
- 注意: `wall` は裏と両端、`stack` は底、`limb` は両端が開く。端は地面に埋めるか、ほかの岩で隠す
- 色: 形だけが返る。例は石の種類ごとの `rockMaterial` を両面で使い、`aRock` に箱の `rock` を渡す
- 近い物: 崖に囲まれた土地そのもの（上に城や砦を建てる）は `algorithms/terrain/index` の `crag`
- 値: `block` は塊の幅と高さ、`push` は出入り、`step` は格子の細かさ。`limb` は輪やUの字に曲がる線では作れない

| 値の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `wall` | 崖 | 岩の壁、断崖、切り立った崖、渓谷の壁、海岸の崖、cliff face | 足元の線に沿って立ち上がる、塊に割れた岩の壁 |
| `stack` | 立ち岩 | 海食柱、離れ岩、奇岩、岩の塔、そびえる岩、sea stack | 地面から1本で立つ、上ほど細いごつごつした岩の柱 |
| `limb` | 岩の腕 | 岩のアーチ、天然橋、岩の橋、倒れた岩の柱、rock arch、natural bridge | 通した線に沿って太る、空中を渡る岩 |
| `columns` | 柱状節理 | 材木岩、六角柱の岩、玄武岩の柱、柱の崖、basalt columns | 六角の柱が段々に並び、頭の高さがふぞろいな岩 |

`works/<作品名>/` に置くファイル。奥に崖、左に柱状節理、まん中に岩のアーチ、右に立ち岩を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/crag": ["columns", "crag", "limb", "meshOf", "stack", "wall", "whole"],
		"../../src/parts/rocks/standard": ["rockMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "drawn",
			"takes": ["scene", "box", "kind"],
			"do": [
				{ "let": { "shape": "=meshOf(box)", "geometry": "=new T.BufferGeometry()", "look": "=rockMaterial(kind)" } },
				["geometry.setAttribute", "position", "=new T.BufferAttribute(shape.position, 3)"],
				["geometry.setAttribute", "normal", "=new T.BufferAttribute(shape.normal, 3)"],
				["geometry.setAttribute", "aRock", "=new T.Float32BufferAttribute(box.rock, 4)"],
				["geometry.setIndex", "=new T.BufferAttribute(shape.index, 1)"],
				{ "set": { "look.side": "=T.DoubleSide" } },
				{ "let": { "mesh": "=new T.Mesh(geometry, look)" } },
				{ "set": { "mesh.castShadow": true, "mesh.receiveShadow": true } },
				["scene.add", "=mesh"]
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "cliff": "=crag()", "organ": "=crag()", "arch": "=crag()", "lone": "=crag()" } },
				{ "note": "崖。線を +x へ進むので、最後の true で手前（+z）を表にする" },
				{ "let": { "feet": "=[-11, -5, 0, 5, 11].map((x, i) => ({ x, z: -5 - (i % 2), low: -0.6, high: 6.5 + (i % 3) }))" } },
				["whole", { "$": ["wall", "=cliff", "=feet", { "block": [2.4, 1.6], "push": 0.8, "step": 0.25, "lean": 0.1, "seed": 4 }, true] }],
				{ "note": "柱状節理。ragged は頭のふぞろい（m）" },
				["columns", "=organ", "=[{ x: -10, z: 1, low: 0, high: 4.6 }, { x: -5.5, z: 1.4, low: 0, high: 4 }]", { "wide": 0.6, "deep": 4, "seed": 31, "ragged": 0.9, "under": 0.3 }, true],
				{ "let": { "line": "=Array.from({ length: 13 }, (_, i) => Math.PI * i / 12).map((a) => [[0.4 - 2.8 * Math.cos(a), 4.2 * Math.max(0, Math.sin(a)) ** 0.62 - 0.6, 1.5], 0.7 + 0.45 * Math.abs(Math.cos(a))])" } },
				["whole", { "$": ["limb", "=arch", "=line", { "block": [1.4, 1.1], "push": 0.35, "step": 0.18, "seed": 63 }] }],
				["whole", { "$": ["stack", "=lone", { "x": 7.5, "z": 0.5, "low": -0.4, "high": 7.5, "wide": 1.7 }, { "block": [1.8, 1.2], "push": 0.6, "step": 0.22, "seed": 5 }] }],
				["drawn", "=scene", "=cliff", "sandstone"],
				["drawn", "=scene", "=organ", "basalt"],
				["drawn", "=scene", "=arch", "granite"],
				["drawn", "=scene", "=lone", "limestone"]
			]
		}
	]
}
```

- `"low": -0.4, "high": 7.5, "wide": 1.7` を `"low": -0.4, "high": 11, "wide": 1.7` にすると、立ち岩が高く細長い柱になる。

<!-- 確かめた版 bafe18 -->
