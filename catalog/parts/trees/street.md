# 庭や街路に置ける広葉樹とヤシ

広葉樹は太い幹が枝分かれして、幅のある樹冠を支える。葉のまとまりの間に枝と空が見える。ヤシは少し傾いた幹の先に裂けた葉が広がる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 広葉樹、木立、庭木、街路樹、並木、樹冠、木陰、ヤシ、ココヤシ、broadleaf、shade tree、coconut palm
- 向く: 庭の格子越しに枝や幹を見せる。道の両側に高さと向きを変えて並べる。
- 向かない: 同じ場所で葉の色や量を季節ごとに変える場面には [季節で葉が変わる広葉樹](../../works/island-harvest/forest.md)（`works/island-harvest/forest`）。
- 置き方: `streetTrees` に木の配列を渡す。原点は幹の根元。各木の `x`、`z`、`height` はメートル、`turn` はラジアン。斜面では `y` にその木の地面の高さを渡す。
- 撮り方: 人物の後ろに複数置くときは、幹の位置を横にずらし、葉の隙間が残るように奥行きと高さを変える。

| `kind` | 形と選び方 |
| --- | --- |
| `shade` | 枝分かれした幹と、横に広がる広葉樹の樹冠 |
| `coconut` | 傾いた細い幹と、先端から放射状に広がるヤシの葉 |

`works/<作品名>/` に置く例。地面の高さ0に、広葉樹とヤシを離して立てる。

```json
{
	"format": "film",
	"needs": { "../../src/parts/trees/street": ["streetTrees"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"trees": [
							{ "kind": "shade", "x": -1.2, "z": 0, "height": 3.2, "turn": 0.4 },
							{ "kind": "coconut", "x": 1.4, "z": -0.45, "height": 3.9, "turn": 2.3 }
						]
					}
				},
				["scene.add", "=streetTrees(trees)"]
			]
		}
	]
}
```

<!-- 確かめた版 137dcd -->
