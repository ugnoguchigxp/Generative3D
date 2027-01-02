# 稲妻の枝分かれした道筋（落雷、放電の火花の形）

2点を結ぶぎざぎざの折れ線と、途中から分かれて空中で消える細い枝を作る。空から地面へ落ちる雷にも、2つの玉の間を横に飛ぶ放電にもなる。返るのは線の形だけで、太さと光は描く側で付ける。例は白い芯を青い光で包んだ、夜空に映える簡素な絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 稲妻、いなずま、雷、稲光、落雷、放電、電撃、火花放電、枝分かれする線、lightning、lightning bolt、electric arc
- 向く: 夜空から石の柱に雷が落ちる画。電極の間に火花が飛ぶ仕組みを見せる解説の画。枝の出方を種や値で見比べる画
- 向かない: 台本で人や神が雷を放つ場面は `spells/thunder`
- 置き方: `from` に始まる点、`to` に落ちる点を m で渡す。どちらも好きな高さでよい
- 値: `branches` は枝の数（0〜40、省くと5）、`rough` は横へずれる大きさ（0〜0.5、省くと0.16。0はまっすぐ）
- 返る物: 線の並びで、1本目が `from` から `to` まで続く幹。2本目からが枝。`thick` は始まりの太さ、`ends` は終わりの太さ
- 描き方: 例は線の区切りごとに円柱を置き、外側に透ける光を重ねる。`thick` と `ends` の間で太さを変える
- 動き: 時間で形は変わらない。瞬かせるには、種を替えた道筋を作って順に出し分ける
- 撮り方: 暗い空を背にすると、芯と枝が見える

`works/<作品名>/` に置くファイル。左は空から石柱へ落ちる雷、右は2つの玉の間の放電。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/bolt": ["bolt"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "drawn",
			"takes": ["scene", "streaks", "width"],
			"do": [
				{ "let": { "core": "=new T.MeshBasicMaterial({ color: '#f6f8ff' })", "glow": "=new T.MeshBasicMaterial({ color: '#5a74ff', transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false })" } },
				{
					"for": "streak",
					"of": "=streaks",
					"do": [
						{
							"for": "i",
							"of": "=[...Array(streak.line.length - 1).keys()]",
							"do": [
								{ "let": { "a": "=new T.Vector3(...streak.line[i])", "b": "=new T.Vector3(...streak.line[i + 1])" } },
								{ "let": { "along": "=b.clone().sub(a)", "thick": "=width * (streak.thick + (streak.ends - streak.thick) * i / (streak.line.length - 1)) + width * 0.12" } },
								{ "for": "layer", "of": "=[[core, 1], [glow, 3.2]]", "do": [
									{ "let": { "piece": "=new T.Mesh(new T.CylinderGeometry(thick * layer[1], thick * layer[1], along.length(), 6), layer[0])" } },
									["piece.position.copy", "=a.clone().add(b).multiplyScalar(0.5)"],
									["piece.quaternion.setFromUnitVectors", "=new T.Vector3(0, 1, 0)", "=along.clone().normalize()"],
									["scene.add", "=piece"]
								] }
							]
						}
					]
				}
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "set": { "scene.background": "=new T.Color('#141a2e')" } },
				{ "let": { "stone": "=new T.MeshStandardMaterial({ color: '#56545a', roughness: 0.9 })" } },
				{ "let": { "pillar": "=new T.Mesh(new T.BoxGeometry(0.7, 1.4, 0.7).translate(-2, 0.7, 0), stone)" } },
				["scene.add", "=pillar"],
				["drawn", "=scene", { "$": ["bolt", { "from": [-1.2, 7, 0], "to": [-2, 1.4, 0], "branches": 7 }, 7] }, 0.035],
				{ "note": "右の放電。玉の間をまっすぐに近く走らせるときは branches を減らす" },
				{ "for": "x", "of": [0.6, 3.6], "do": [
					{ "let": { "ball": "=new T.Mesh(new T.SphereGeometry(0.34, 24, 16).translate(x, 2.2, 0), new T.MeshStandardMaterial({ color: '#c8a45a', metalness: 0.6, roughness: 0.35 }))", "post": "=new T.Mesh(new T.CylinderGeometry(0.08, 0.14, 2.2, 10).translate(x, 1.1, 0), stone)" } },
					["scene.add", "=ball", "=post"]
				] },
				["drawn", "=scene", { "$": ["bolt", { "from": [0.9, 2.2, 0], "to": [3.3, 2.2, 0], "branches": 3, "rough": 0.2 }, 12] }, 0.022]
			]
		}
	]
}
```

- `"branches": 7` を `"branches": 25` にすると、石柱に落ちる雷の枝が増える。
- `"branches": 3, "rough": 0.2` を `"branches": 3, "rough": 0` にすると、玉の間の幹がまっすぐな線になる。

<!-- 確かめた版 072000 -->
