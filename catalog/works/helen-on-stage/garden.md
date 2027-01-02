# つる花の格子と木立のある井戸の庭

二列の木格子につるが伸び、先に淡い色の筒形の花がつく。格子越しに広葉樹の幹と枝が見え、根元にはシダや背の低い草が生えている。格子の間は土の小道が通る。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 庭、井戸の庭、花棚、木格子、木製トレリス、つる植物、スイカズラ、シダ、土の小道、arbor、trellis、honeysuckle
- 向く: 格子越しに庭の奥を見せる。二人の手元から格子の花へ切り替える。
- 向かない: ポンプの水を手に受ける場面には [井戸のセット](../../../works/helen-on-stage/well.json)。
- 置き方: 地面は高さ0。木格子は中央から左右1.36 m、開口は +z と −z。元の場面では中央の板敷きに二人が立つ。
- 撮り方: 小道から格子を斜めに撮ると、手前の花の茎と格子の向こうの木立が見える。
- 近い物: 木を一本ずつ配置するときは [共用の樹木](../../parts/trees/street.md)。

`works/<作品名>/` に置く例。試写用の床がある場合は、庭の地面を床より少し上げる。

```json
{
	"format": "film",
	"needs": {
		"three": ["Group"],
		"../../works/helen-on-stage/build": ["kit"],
		"../../works/helen-on-stage/garden": ["plantGarden"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "{ smudge }": "=kit()", "garden": "=new Group()" } },
				{ "set": { "garden.position.y": 0.06 } },
				["plantGarden", "=garden", "=smudge"],
				["scene.add", "=garden"]
			]
		}
	]
}
```

<!-- 確かめた版 7503fd -->
