# 公園や広場の噴水（トレヴィの泉型・壁泉・大噴水など11種）

石の水盤や池から水が噴き上がり、受け皿から筋になって落ちる噴水を1基組む。値 `style` で、庭の段鉢、壁の獅子の口、宮殿の前の泉、湖に上がる水柱などから選ぶ。石の目地や縁の刻みまで描き込む、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 泉、噴水池、水盤、ファウンテン、水の演出、水景、fountain、water fountain
- 向く: 公園や広場の真ん中の噴水を大写しにする画。世界の名所の噴水を順に見せる画。高く噴き上がる水柱を引きで見せる画
- 向かない: 台本で噴水のそばに人が立つ場面は `props/fountain`。噴水のある石の町の広場は `stages/stone-town`
- 置き方: 原点は噴水の真ん中の地面で y = 0。壁や宮殿がある種類は壁が奥（-z）で、正面は +z
- 水: 組んだ形は石だけ。水面は `levels`、水の筋は `running` で作り、彫刻は `figures` の名前の GLB を読んで置く（例のとおり）
- 値: `width` は幅（m）、`flow` は水の量（0で止まる、1.8まで）。`tiers` は段の数、`count` は水の筋の数、`material` は石の色
- 値: `outline` は池の形で丸・八角・花形。`ornament` は中央や水の口の飾りで、天使、つぼ、岩、獅子などから選ぶ
- 注意: `geneva` と `bellagio` は湖の上の水柱で、幅が数百 m ある

| `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `bethesda` | ベセスダ型の噴水 | ベセスダの噴水、天使の噴水、セントラルパーク | 広い丸い池の中に、二段の鉢を重ねて上に天使が立つ噴水 |
| `tiered` | 段鉢の噴水 | 二段の噴水、広場の噴水、tiered fountain | 花形の池に、鉢を段に重ねた噴水 |
| `spring` | 球の湧水 | 湧き水、石の球の泉、球の噴水 | 八角の池の球を、薄い水が伝い落ちる泉 |
| ring | 輪の噴水 | 池の噴水、円形噴水 | 輪に並んだ口から内向きの弧が上がり、真ん中に水柱が立つ噴水 |
| `wall` | 壁泉 | 獅子頭の噴水、ライオンの噴水、壁の噴水、wall fountain | 壁の獅子の口から、長い水槽へ落ちる噴水 |
| `steps` | 階段の噴水 | カスケード、水の階段、cascade | 四角い水盤から、次の段へ順に落ちる噴水 |
| `floor` | 床の噴水 | 水遊びの噴水、ポップジェット、splash pad | 平らな石の床の格子から、水柱が立ち上がる噴水 |
| `buckingham` | バッキンガム型の噴水 | バッキンガム噴水、シカゴの噴水、大噴水 | 三段の水盤と、中央の高い水柱がある大きな噴水 |
| `trevi` | トレヴィ型の噴水 | トレヴィの泉、ローマの噴水、トレビの泉 | 宮殿の壁の前の像と岩場から、水が池へ落ちる泉 |
| `geneva` | ジュネーブ型の大噴水 | ジェドー、レマン湖の噴水、ジュネーブの大噴水 | 湖の上に高く上がる一本の水柱 |
| `bellagio` | ベラージオ型の噴水 | ラスベガスの噴水、噴水ショー、音楽噴水 | 湖の上に、列や輪の形で並ぶ水柱 |

`works/<作品名>/` に置くファイル。石の水盤と天使を置き、水面を張って、筋の上を水の粒が流れる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"three/examples/jsm/loaders/GLTFLoader.js": ["GLTFLoader"],
		"../../src/algorithms/fountain": ["fountainPlan"],
		"../../src/stages/fountain-water": ["levels", "running"],
		"../../src/parts/fountains/sculptures": ["sculptures"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plan": { "$": ["fountainPlan", { "style": "bethesda" }, 41] }, "whole": "=new T.Group()" } },
				["whole.add", "=new T.Mesh(builtGeometry([{ shape: plan.body, x: 0, y: 0, z: 0, turn: 0 }]), landmarkMaterial())"],
				{ "note": "天使や獅子の頭は body に入らない。figures の名前の GLB を読み、足元・大きさ・向きを合わせる" },
				{ "for": "it", "of": "=plan.figures", "do": [
					{ "let": { "loaded": { "$await": "=new GLTFLoader().loadAsync(sculptures[it.name].href)" } } },
					{ "let": { "figure": "=loaded.scene.children[0]" } },
					{ "set": { "figure.material": "=new T.MeshStandardMaterial({ color: new T.Color().setRGB(...it.colour, T.SRGBColorSpace), roughness: 0.6, vertexColors: Boolean(figure.geometry.getAttribute('color')) })" } },
					["figure.position.set", "=...it.foot"],
					["figure.scale.setScalar", "=it.size"],
					{ "set": { "figure.rotation.y": "=it.turn" } },
					["whole.add", "=figure"]
				] },
				["whole.add", "=new T.Mesh(levels(plan), new T.MeshStandardMaterial({ color: '#4f8a94', roughness: 0.25, transparent: true, opacity: 0.8, side: T.DoubleSide }))"],
				["whole.add", "=new T.Mesh(running(plan), new T.MeshStandardMaterial({ color: '#dceff5', roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }))"],
				{ "note": "筋ごとに8粒。path(0) が出口、path(1) が落ちる先で、seconds が落ちるまでの秒" },
				{ "let": { "many": 8, "drops": "=new T.BufferAttribute(new Float32Array(plan.streams.length * 8 * 3), 3)" } },
				{ "let": { "spray": "=new T.Points(new T.BufferGeometry().setAttribute('position', drops), new T.PointsMaterial({ color: '#ffffff', size: plan.values.width * 0.008 }))" } },
				["whole.add", "=spray"],
				{ "def": "flow", "takes": ["t"], "do": [
					{ "for": "i", "from": 0, "below": "=plan.streams.length", "do": [
						{ "for": "j", "from": 0, "below": "=many", "do": [
							{ "let": { "stream": "=plan.streams[i]" } },
							["drops.setXYZ", "=i * many + j", "=...stream.path((t / stream.seconds + j / many + stream.phase) % 1)"]
						] }
					] },
					{ "set": { "drops.needsUpdate": true } }
				] },
				["flow", 0],
				{ "note": "湖の水柱は水面が y = 0 なので、床とちらつかないように少し浮かせる" },
				{ "set": { "whole.position.y": "=plan.pools[0].lake ? plan.values.width * 0.002 : 0" } },
				["scene.add", "=whole"],
				{ "give": "=flow" }
			]
		}
	]
}
```

- `"style": "wall"` で、獅子の頭3つから長い水槽へ水が落ちる壁泉になる。
- `"style": "trevi"` で、像の並ぶ宮殿の壁と岩場の泉になる。
- `"style": "floor"` で、石の床の格子から水柱が並んで立つ。

<!-- 確かめた版 05cd77 -->
