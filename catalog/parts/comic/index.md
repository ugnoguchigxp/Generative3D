# 一枚絵に重ねる漫画の集中線・流線・漫符

長さの違う線が束になり、画面の端から一点へ向かって細くなる。真ん中は楕円に空き、下に描いた星がそのまま見える。題や字幕の場所を空けると、そこを横切る線だけが縁取りごと途中で切れる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: マンガ、漫画的表現、漫画表現、放射線、放射状の線、注目線、強調線、集中線の背景、視線誘導、静止画、扉絵、漫画背景、Canvas、manga、comic effects、漫符、汗、涙、怒り、星、平行線、動線、震え線、radial lines、focus lines、burst lines、drawComic、parts/comic/index
- 向く: 扉絵で星に視線を集める。星の下に題を置き、文字を隠さず周りを強調する。平行線を引く、汗や疑問符を添える
- 向かない: 動く顔の横に気づきの印を出す、物が当たった瞬間に衝撃線を出す、といった時間の指定は `film/comic/index`
- 置き方: 紙の中心が原点、右と上が正。縦横比が違う絵でも紙の比率を保って中央に収める。紙を横1.6 m、縦0.9 m、絵を800×450画素にすると、横0.1 m が右へ50画素
- 余白: 中央の穴は横と縦の半径、題を守る長方形は中心と全幅・全高で指定する
- 使い回し: 同じ配置なら[線の計算](../../../src/algorithms/comic.ts)は一度でよい。下絵を塗ってから線を重ねる。[線の太さや密度の選び方](../../../docs/comic.md)

星に向かう集中線を描き、下の題の周りを空ける。例では完成した一枚絵をカメラに向く板に貼る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/comic": ["comic"],
		"../../src/parts/comic": ["drawComic"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"lines": {
							"$": [
								"comic",
								{
									"page": { "wide": 1.6, "high": 0.9 },
									"items": [
										{
											"kind": "rays",
											"id": "star",
											"at": [0, 0.05],
											"edge": true,
											"hole": [0.21, 0.19],
											"reach": 0.95,
											"width": 0.012,
											"rim": 0.002
										}
									],
									"reserved": [
										{ "kind": "rect", "id": "title", "at": [0, -0.32], "wide": 0.52, "high": 0.13 }
									]
								},
								73
							]
						}
					}
				},
				{ "let": { "paper": { "$": ["document.createElement", "canvas"] } } },
				{ "set": { "paper.width": 800, "paper.height": 450 } },
				{ "let": { "c": { "$": ["paper.getContext", "2d"] } } },
				{ "set": { "c.fillStyle": "#253b50" } },
				["c.fillRect", 0, 0, 800, 450],
				{ "set": { "c.fillStyle": "#ffdda1" } },
				[
					"c.fill",
					{
						"$": [
							"new Path2D",
							"M400 120 Q410 190 475 200 Q410 210 400 280 Q390 210 325 200 Q390 190 400 120"
						]
					}
				],
				{ "set": { "c.font": "bold 36px sans-serif", "c.textAlign": "center" } },
				["c.fillText", "星の呼び鈴", 400, 397],
				["drawComic", "=c", "=lines", { "ink": "#ffe7b6", "rim": "#924e3f" }],
				{ "let": { "map": "=new T.CanvasTexture(paper)" } },
				{ "set": { "map.colorSpace": "=T.SRGBColorSpace" } },
				{
					"let": { "card": "=new T.Sprite(new T.SpriteMaterial({ map, sizeAttenuation: false }))" }
				},
				{ "set": { "card.position.y": 1 } },
				["card.scale.set", 0.8, 0.45, 1],
				["scene.add", "=card"]
			]
		}
	]
}
```

<!-- 確かめた版 df760a -->
