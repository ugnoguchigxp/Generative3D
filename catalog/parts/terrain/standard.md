# 歩ける大きさの海辺の大地。草の塚の農地、砂の浜、岩の小島

草とヒースの地面に灰色の岩が塚のように盛り上がり、岸で石浜や砂に変わる起伏のある土地。寄る所には草の穂が生え、風に揺らせる。グリーンランドやヴィンランドの北の海辺を想定した描き込みの絵柄で、木は無い。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 地面、大地、地形、フィヨルド、草原、原っぱ、草地、牧草地、野原、丘、海岸、浜辺、砂浜、岩場、小島、terrain、ground、coast、shore、island
- 向く: 北の海辺の草地で人が話す場面。家を建てる平らな所を用意する画。岩の小島を引きで見せて、港や家の場所を説明する画
- 向かない: 石の岸壁や街の港は `stages/stone-quay`。森の中は `stages/forest-pond`
- 置き方: 人や物は、その場所の `height` から `zero` を引いた高さに置く。`zero` に水面の高さを渡すと、水面が y = 0 になる
- 平らな所: 建てる所は `keep` に入れる。`high` を省くと所ごとに高さが決まり、並べた所どうしに段が付く
- 水: 水は作らない。板か `film/open-sea/ocean` の波を置く。水際は `fjord-farm` と `strand` で原点から −z へ約13〜15 m
- 範囲: `wide`×`deep` の外には何も無い。端の切れ目が画に入らない向きと高さから撮る
- 草の穂: `near` の範囲だけに生える。寄って撮る所は `near` に入れる
- 注意: `fjord-farm` は真ん中の近くにも大きな岩が出る。目の高さの画は、岩が人を隠さない位置から撮る
- 注意: 寄ると、石浜は角張った石を敷いた石畳のように、砂浜は縞がそろった波紋に見える

| `kind` | 土地 |
| --- | --- |
| `fjord-farm` | フィヨルドの農地。霜で盛り上がった草の塚と岩、奥に石浜と水 |
| `strand` | 草地と砂の浜。奥に水 |
| `skerry` | 海から出た岩の小島。差し渡しは `across` で8〜80 m |
| `flat`・`hill`・`spur`・`crag`・`lake`・`ridge` | 城を建てる数百 m の土地。石と草の穂は置かれない |

`works/<作品名>/` に置くファイル。農地の真ん中を平らに踏み固め、水面の板を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/terrain": ["terrain"],
		"../../src/parts/terrain/standard": ["createTerrain"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "land": { "$": ["terrain", { "kind": "fjord-farm", "keep": [{ "at": [0, 0], "long": 9, "wide": 7, "trodden": 0.8, "clear": true }], "ways": [{ "points": [[0, -3], [2, -8], [1, -14]], "wide": 1 }] }, 23] } } },
				{ "note": "zero に水面の高さを渡すと、水面が y = 0 になる" },
				{ "let": { "ground": "=createTerrain(land, { wide: 60, deep: 44, near: { wide: 24, deep: 20 }, seen: { from: [0, 4], full: 5 }, zero: land.water, seed: 23 })" } },
				["scene.add", "=ground.object"],
				{ "note": "水は作り手に無いので、板を置く" },
				{ "let": { "sea": "=new T.Mesh(new T.PlaneGeometry(60, 44).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#3f6470', transparent: true, opacity: 0.75 }))" } },
				{ "set": { "sea.position.y": 0 } },
				["scene.add", "=sea"],
				{ "give": { "$fn": ["t"], "do": [["ground.at", "=t"]] } }
			]
		}
	]
}
```

- `"kind": "strand"` で、草地と砂の浜になる。
- `"kind": "skerry"` で、海に囲まれた岩の小島になる。

<!-- 確かめた版 67c3a5 -->
