# 物や地面の上に積もる雪（屋根、岩、柵、地面に雪をかぶせる）

渡した形の、空を向いた面の上に、白い雪の衣をかぶせる。広くて平らな所は厚く、細い物には薄く、縁は丸く盛り上がる。急な斜面には積もらない。屋根や岩、横木の形にそのまま沿い、踏まれた通り道のように雪の無い所も作れる。例はなめらかな白の簡素な絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 雪、積雪、積もる雪、雪を積もらせる、雪かぶり、雪化粧、冠雪、屋根の雪、雪の地面、雪景色、snow、snow cover
- 向く: 家の屋根や岩、柵に雪が積もった冬の画。通り道だけ雪の無い庭を見下ろす画
- 向かない: 足跡の列がある雪の床1枚は `things/floor`。台本の雪の日の庭は `stages/log-yard`。降ってくる雪は作らない
- 置き方: `shape` に形の `position` と `index` を渡す。雪は元の形と同じ座標に返るので、同じ場所に置く
- 描き方: 角は元の面の上にあり、`extra.lift` を足すと雪の厚みになる。何割かだけ足すと薄い雪になる
- 値: `deep` は広く平らな面の厚さ（m）。`kept` は場所ごとに残る割合（0〜1）、値 cut はその辺りの面を分ける大きさ（m）
- 注意: 上に屋根などがあっても積もる。軒下を空けるには、`openSky` に同じ形を渡し、返った物を `kept` にする
- 注意: 粗い面の上で `kept` を変えるときは 値 cut を渡す。渡さないと面の角の値だけで決まる
- 形の決まり: 三角の角が外から見て左回りの形を渡す。裏返った面には積もらない

`works/<作品名>/` に置くファイル。石の家、大岩、横木、地面に雪を積もらせ、地面には通り道を残す。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/house": ["house"],
		"../../src/algorithms/rock": ["rock", "rockForms"],
		"../../src/algorithms/snow": ["snowOn"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "coated",
			"takes": ["scene", "geometry", "asked"],
			"do": [
				{ "let": { "own": { "$": ["snowOn", { "...": "=asked", "shape": { "position": "=geometry.attributes.position.array", "index": "=geometry.index.array" } }, 3] } } },
				{ "note": "lift を足すと、面の上に厚みが出る" },
				{ "let": { "raised": "=Float32Array.from(own.position, (v, i) => v + own.extra.lift.data[i])", "snow": "=new T.BufferGeometry()" } },
				["snow.setAttribute", "position", "=new T.BufferAttribute(raised, 3)"],
				["snow.setAttribute", "normal", "=new T.BufferAttribute(own.normal, 3)"],
				["snow.setIndex", "=new T.BufferAttribute(own.index, 1)"],
				{ "let": { "mesh": "=new T.Mesh(snow, new T.MeshStandardMaterial({ color: '#f2f5fa', roughness: 0.9 }))" } },
				{ "set": { "mesh.castShadow": true, "mesh.receiveShadow": true } },
				["scene.add", "=mesh"]
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["house", { "style": "stone", "wide": 5, "deep": 5, "floors": 1 }, 5] } } },
				{ "let": { "home": "=builtGeometry([{ shape: it.shape, x: -3.2, y: 0, z: -1.5, turn: 0 }])" } },
				{ "let": { "house_": "=new T.Mesh(home, landmarkMaterial())" } },
				{ "set": { "house_.castShadow": true, "house_.receiveShadow": true } },
				["scene.add", "=house_"],
				["coated", "=scene", "=home", { "deep": 0.22 }],
				{ "let": { "stone": "=rock({ ...rockForms.sandstone, metres: 2.4 }, 4)", "boulder": "=new T.BufferGeometry()" } },
				["boulder.setAttribute", "position", "=new T.BufferAttribute(stone.position, 3)"],
				["boulder.setAttribute", "normal", "=new T.BufferAttribute(stone.normal, 3)"],
				["boulder.setIndex", "=new T.BufferAttribute(stone.index, 1)"],
				["boulder.translate", 2, 0, -0.6],
				["scene.add", "=new T.Mesh(boulder, new T.MeshStandardMaterial({ color: '#8f7d62', roughness: 0.9, flatShading: true }))"],
				["coated", "=scene", "=boulder", { "deep": 0.22 }],
				{ "note": "横木と杭。細い物には少しだけ積もる" },
				{ "let": { "wood": "=new T.MeshStandardMaterial({ color: '#6b4a30' })", "bars": "=[[4, 0.1, 0.24, 0.6, 0.75], [0.14, 1, 0.14, -1.2, 0.5], [0.14, 1, 0.14, 2.4, 0.5]]" } },
				{
					"for": "bar",
					"of": "=bars",
					"do": [
						{ "let": { "timber": "=new T.BoxGeometry(bar[0], bar[1], bar[2]).translate(bar[3], bar[4], 2.2)" } },
						["scene.add", "=new T.Mesh(timber, wood)"],
						["coated", "=scene", "=timber", { "deep": 0.16 }]
					]
				},
				{ "note": "地面。x = 0.4 の帯を通り道にして雪を減らす。cut で面を細かく分けないと帯が出ない" },
				{ "let": { "ground": "=new T.PlaneGeometry(13, 9).rotateX(-Math.PI / 2)" } },
				["coated", "=scene", "=ground", { "deep": 0.14, "kept": { "$fn": ["x", "y", "z"], "give": "=Math.abs(x - 0.4 - 0.25 * z) < 0.45 && z > -1 ? 0 : 1" }, "cut": { "$fn": [], "give": 0.2 } }]
			]
		}
	]
}
```

- `"=home", { "deep": 0.22 }` を `"=home", { "deep": 0.4 }` にすると、家の屋根の雪が厚くなる。

<!-- 確かめた版 a3de0c -->
