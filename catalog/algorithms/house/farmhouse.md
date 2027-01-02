# 土壁・白壁・れんがを選べる瓦屋根の農家

瓦の重なりが見える切妻の平屋。低い石の基礎に木戸と格子窓があり、戸口の敷石から農道へ出られる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 農家、農村、古民家、瓦屋根、土壁、赤れんが、格子窓、農家の外観、田園の家、farmhouse、rural house、tile roof
- 向く: 田畑の脇に外観を置く。瓦の重なりや戸口を斜め前から見せる。
- 向かない: 土間の内側で撮影する台本は `stages/old-house`。
- 置き方: 正面の下端の中央が原点。正面は +Z。奥行きは −Z に伸びる。間口 `wide`、奥行き `deep`、軒の出 `eaves` はメートル。
- 戸と窓: `bays` は正面の間数。`entry` と `windows` は正面から見て左から0で数える。`doorX` は戸口の中心座標。

| `wall` | 仕上げ |
| --- | --- |
| `lime` | くすんだ白壁 |
| `earth` | 暖色の土壁 |
| `brick` | 赤茶色のれんが |

`works/<作品名>/` に置く例。土壁の農家を一軒置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["Mesh"],
		"../../src/algorithms/house/farmhouse": ["farmhouse"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [{
		"def": "placed", "takes": ["scene"], "do": [
			{ "let": { "home": "=farmhouse({wide:6,deep:5,eaves:.58,wall:'earth',entry:1,windows:[0,2]},37)" } },
			["scene.add", "=new Mesh(builtGeometry([{shape:home.shape,x:0,y:0,z:0,turn:0}]),landmarkMaterial())"]
		]
	}]
}
```

<!-- 確かめた版 8215ff -->
