# ヨーロッパの城（白鳥城、湖の城、十字軍の城、木の砦など西洋の城8種）

地形から縄張りを決め、城壁、塔、門、館を組んだ城を1つ建てる。値 `known` で、丘の上の木の砦から、尾根や岩山の石の城、
湖の城、平地の城館、おとぎ話の城まで選ぶ。建物は人よりずっと大きく、例の形は地面を含めて一辺約90〜175 m。石と屋根を描き込む写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 城、西洋の城、ヨーロッパの城、中世の城、お城、城塞、要塞、古城、王の城、領主の城、castle、fortress、château
- 向く: 中世の王や騎士、お姫様の話で、城の全体を遠くから見せる画。城の造りや時代ごとの違いを、並べて見比べる解説
- 向かない: 日本の城は名所の建物の天守、城門の前で人が話す台本は `stages/japanese-castle`。石の城の室内は `stages/room`
- 置き方: 計画の座標は m で、+y が上、+z が訪れる人の側。地面の高さは `ground`、水面は `water`。建物の下の端は高さ0ではない
- 地面と水: `castleShape` の形は建物だけで、草や木は無い。地面は `ground` と `cover` から板を作り、水面の板を `water` の高さに置く
- 値: `known` の値と種を `castle` に渡す。`knownSeeds` が、その城らしく見える種。`state` を `ruin` にすると廃墟になる
- 撮り方: 斜め上から引くと、縄張りと塔の高さが分かる
- 史実: 名前の城の写しではなく、地形・時代・地方・格をそろえて組んだ城。間取りと塔の数は実物と違う
- 近い物: 地形の無い石の城1つは `algorithms/landmark/index` の `castle`、日本の天守も同じ説明文

| `known` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `motte` | 土と木の城 | モット・アンド・ベーリー、木の砦、砦、motte and bailey | 土を盛った丘の上の、木の柵と塔の城 |
| `gaillard` | ガイヤール城風の城 | シャトー・ガイヤール、尾根の城、Château Gaillard | 尾根の先に、城壁と塔が連なる石の城 |
| `krak` | クラック・デ・シュヴァリエ風の城 | 十字軍の城、二重の城壁の丘の城、Krak des Chevaliers | 丘の上で、二重の城壁に囲まれた石の城 |
| `beaumaris` | ボーマリス城風の城 | 平地の堀の城、ウェールズの城、Beaumaris | 平地で堀に囲まれた、二重の城壁の城 |
| `segovia` | セゴビア城風の城 | アルカサル、スペインの城、岩山の城、Segovia | 岩山の上に、主塔と館が載る城 |
| `chambord` | シャンボール城風の城 | 城館、フランスの城、ルネサンスの城、Chambord | 平地に建つ、丸い塔ととがった屋根の大きな館 |
| `neuschwanstein` | ノイシュヴァンシュタイン城風の城 | 白鳥城、おとぎ話の城、ドイツの城、Neuschwanstein | 山の背に、細い塔が高く立つ城 |
| `chillon` | シヨン城風の城 | 湖の城、水の城、スイスの城、Chillon | 湖の岸の島に、塔と館が寄り集まる城 |

`works/<作品名>/` に置くファイル。地面と水面を添えて、白鳥城風の城を建てる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/castle": ["castle", "known", "knownSeeds"],
		"../../src/algorithms/castle/shape": ["castleShape"],
		"../../src/algorithms/terrain": ["terrain"],
		"../../src/parts/terrain/standard": ["groundSheet"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "name": "neuschwanstein" } },
				{ "let": { "it": { "$": ["castle", { "...": "=known[name]" }, "=knownSeeds[name]"] } } },
				{ "let": { "whole": "=new T.Group()", "stone": { "$": ["landmarkMaterial"] } } },
				{ "for": "part", "of": "=castleShape(it, 1).parts.filter((p) => p.index.length)", "do": [["whole.add", "=new T.Mesh(builtGeometry([{ shape: part, x: 0, y: 0, z: 0, turn: 0 }]), stone)"]] },
				{ "note": "地面の板は、建物の周りを少し広く取る。崖の下は深くまで追わない" },
				{ "let": { "box": "=new T.Box3().setFromObject(whole)" } },
				{ "let": { "middle": "=box.getCenter(new T.Vector3())", "size": "=box.getSize(new T.Vector3())" } },
				{ "let": { "reach": "=Math.max(size.x, size.z) + 22", "wet": "=it.water > -50" } },
				{ "let": { "low": "=Math.max(box.min.y - 24, wet ? it.water - 0.5 : -10000)" } },
				{ "let": { "cover": "=terrain({ kind: it.values.land, relief: it.values.relief }, knownSeeds[name]).cover" } },
				{ "let": { "land": "=groundSheet({ height: (x, z) => Math.max(it.ground(x + middle.x, z + middle.z), low), cover: (x, z, up) => cover(x + middle.x, z + middle.z, up) }, { wide: reach, deep: reach }, { step: reach / 120, water: it.water })" } },
				{ "set": { "land.position.x": "=middle.x", "land.position.z": "=middle.z" } },
				["whole.add", "=land"],
				{ "let": { "bounds": "=new T.Box3().setFromObject(land)" } },
				{ "if": "wet && bounds.min.y < it.water", "do": [
					{ "let": { "lake": "=new T.Mesh(new T.PlaneGeometry(reach, reach).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4f8c98', transparent: true, opacity: 0.9, roughness: 0.15 }))" } },
					["lake.position.set", "=middle.x", "=it.water", "=middle.z"],
					["whole.add", "=lake"]
				] },
				{ "note": "地面の一番低い所を床（y = 0）に合わせ、まん中を原点にする" },
				["whole.position.set", "=-middle.x", "=-bounds.min.y", "=-middle.z"],
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"name": "neuschwanstein"` の名前を `"chillon"` にすると湖の城、`"motte"` で木の砦、`"krak"` で二重の城壁の城になる。
- `"...": "=known[name]"` の後ろに `"state": "ruin"` を足すと、屋根の落ちた廃墟になる。

<!-- 確かめた版 310f0c -->
