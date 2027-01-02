# 火星の地表と風で削られた岩

赤茶けた砂のうねりの先に、かすんだ山と砂ぼこり色の空が広がる。丸い小石のほか、地面に食い込んだ角の鋭い石を置ける。火星の荒野を想像して作った地形。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 火星の地面、火星表面、火星の荒野、砂漠、赤い砂、砂丘、さざ波、岩場、岩石、転石、風食礫、尖った石、風食岩、火星の岩、火星の空、夕日、Mars surface、Martian landscape、terrain、rocks、ventifact
- 向く: 探査車キュリオシティが岩に乗り上げる。車輪に穴を開ける石の形を横から見せる。
- 向かない: 宇宙から火星全体を見下ろす画には `film/solar/model`。
- 置き方: 地面の座標は x と z、上が +y。原点付近を通る走路は z 方向。全景は空をカメラ中心に置き、半径9 kmの空が入るよう奥の描画距離を12 kmにする。車輪を撮る場所に影の中心を合わせる。
- 注意: `sandAt` は砂の高さ。`groundAt` はとがった岩と個別に置いた石を含む高さ。背景に散らした石は車輪の接地に使わない。
- 空: `day` は昼、`morning` は朝、`evening` は夕方。低い夕日の周りが青みを帯びる。

`works/<作品名>/` に置くファイル。試験用に、地面から高さ16 cmのとがった石を一つ取り出して床に置く。

```json
{
	"format": "film",
	"needs": { "../../film/mars/index": ["marsOutdoors"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"land": {
							"$": [
								"marsOutdoors",
								{
									"seed": 9,
									"cut": [{ "at": [0, 0], "metres": 0.46, "high": 0.16, "faces": 4, "seed": 7 }]
								}
							]
						}
					}
				},
				{ "note": "風に削られた石を一つ取り出す。野外の全景を撮るときは land.scene をそのまま使う。" },
				{ "let": { "stone": "=land.pointed[0]" } },
				{ "set": { "stone.position.y": 0 } },
				["scene.add", "=stone"]
			]
		}
	]
}
```

<!-- 確かめた版 9663ed -->
