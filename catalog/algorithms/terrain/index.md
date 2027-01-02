# 丘・岩山・尾根・湖の島など、地面の形（土地9種）

草と岩で覆われた土地を、値 `kind` で形を選んで置く。丘、川の曲がりに突き出た台地、崖の岩山、湖の島、尾根などは差し渡し数百 m、海辺の農地・砂の浜・岩の小島は数十 m。水面は別に置く。木も建物も無い、斑のある草地の絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 地形、土地、地面、大地、地勢、城の建つ土地、野原、terrain、land、landscape、ground
- 向く: 城や砦、村を建てる土地の形を引きで見せる画。戦や町の場所を上から説明する図。土地の形の違いを見比べる画
- 向かない: 台本で人が野の道に立つ場面は `stages/plain-road`、畑の道は `stages/farmland`。数 km の高い山は `algorithms/mountain/index`
- 置き方: 原点は土地の真ん中。y は `height` の値から `zero` を引いた高さで、例は `zero` を -6 にして川底まで床の上に出す
- 広さ: 例の 360 m は内陸の6種向き。海辺の3種は `wide`・`deep` と水の板を 44〜64 m、`step` を 0.3 にする
- 水: 水は作らない。`water` が水面の高さで、その高さに板を置く。水の無い土地では -99
- 値: `relief` は起伏（0.3〜2）。`keep` は平らにする所、`ways` は踏み分け道
- 撮り方: 斜め上から見下ろすと、台地と川の形が分かる。低い後ろ側からは地面の下が空いて見える
- 丘の見え方: 斜面がゆるく、真上からは平地とほとんど見分けられない
- 近い物: 歩いて寄れる海辺に石と草の穂まで置くなら `parts/terrain/standard`。海辺の3種の形と値は同じ

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `fjord-farm` | フィヨルドの農地 | フィヨルド、グリーンランド、牧草地、fjord | 山に挟まれ、奥に岸と水のある、塚の多い草地 |
| `strand` | 砂の浜 | 砂浜、浜辺、海岸、ヴィンランド、beach | 草地の先に砂の浜と水がある岸 |
| `skerry` | 岩の小島 | 岩礁、岩の島、小島、skerry islet | 海から出た、低い岩の島 |
| `flat` | 平地 | 平野、草原、plain | ほぼ平らな広い土地 |
| `hill` | 丘 | 小山、丘陵、hill | 真ん中が盛り上がった広い丘 |
| `spur` | 尾根の先 | 岬の台地、川の曲がり、台地、promontory | 川の曲がりに突き出た、舌の形の高い土地 |
| `crag` | 岩山 | 断崖、崖の山、crag | 崖に囲まれ、一方だけから登れる岩の山。裏を細い川が横切る |
| `lake` | 湖の島 | 湖、岸辺の島、lake island | 岸に近い水の中の低い島 |
| `ridge` | 山の背 | 尾根、稜線、mountain ridge | 両側へ落ちる細長い尾根 |

`works/<作品名>/` に置くファイル。川の曲がりに突き出た台地を置き、水面の板を張る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/terrain": ["terrain"],
		"../../src/parts/terrain/standard": ["groundSheet"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "land": { "$": ["terrain", { "kind": "spur" }, 23] } } },
				{ "note": "zero を -6 にすると、川底まで床（y = 0）より上に出る" },
				{ "let": { "ground": { "$": ["groundSheet", "=land", { "wide": 360, "deep": 360 }, { "step": 2, "zero": -6, "water": "=land.water" }] } } },
				["scene.add", "=ground"],
				{ "note": "水は作り手に無いので、板を置く。水の無い土地では板を置かない" },
				{ "if": "land.water > -90", "do": [
					{ "let": { "sea": "=new T.Mesh(new T.PlaneGeometry(360, 360).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4f8089', transparent: true, opacity: 0.85 }))" } },
					{ "set": { "sea.position.y": "=land.water + 6" } },
					["scene.add", "=sea"]
				] }
			]
		}
	]
}
```

- `"kind": "spur"` を `"kind": "crag"` にすると、崖に囲まれた岩の山になる。
- `"kind": "spur"` を `"kind": "lake"` にすると、水の中の低い島と手前の岸になる。
- `"kind": "spur"` を `"kind": "skerry"`、360 を 44、`"step": 2` を `"step": 0.3` にすると、岩の小島になる。

<!-- 確かめた版 c3c2be -->
