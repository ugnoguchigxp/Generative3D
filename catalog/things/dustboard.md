# 砂をまいた書き板（指で数を書く、砂の計算盤）

こげ茶の木の枠の低い板に、薄い色の細かい砂が平らに敷いてあり、2本の脚に載る。幅62 cm、奥行き42 cm。
紙が広まる前に、指で字や数を書いては消した道具。面の平らな簡素な絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 砂板、砂盤、砂の板、塵の板、指で書く板、指で書く道具、計算板、書き板、筆算の道具、インドの数学、ブラーマグプタ、アラビア数学、dust board、sand board、sand abacus
- 向く: 昔の学者が、低い台に載せた砂の板で計算する画
- 向かない: この部品だけで字が書かれる場面（砂は平らなまま）。字は `film/counting/dust.ts` の `dustTable` で足せる
- 置き方: 原点は板の足もとの中央で、書く人は手前（+z）に座る
- 値: `feet` は脚の高さで、0なら床にじかに置く形、0.3なら小机の高さ。`wood` は木の種類
- 近い物: 砂の道と人形を載せた盆は `props/sandtray`、地面の砂に描いた図は `props/sandsketch`

`works/<作品名>/` に置くファイル。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/dustboard": ["dustboard"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["dustboard", {}] }] } } },
				["scene.add", "=it"]
			]
		}
	]
}
```

<!-- 確かめた版 933aa4 -->
