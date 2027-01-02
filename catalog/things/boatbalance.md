# 糸と滑車で、二そうのおもちゃの船をつりあわせる実験台

明るい木の柱の上に、真ちゅう色の細い輪。輪にかけた糸の両はしに、赤い船と青い船が一そうずつ下がる。机に載る、高さ52 cm の実験道具。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 滑車、つりあい、てんびん、おもり、実験、理科、教材、pulley、balance、Atwood machine
- 向く: 同じ重さをつるすと小さな力で動くことを、指で触って見せる画
- 向かない: 重い物を人が引き上げる、大きな滑車
- 置き方: 原点は台の底のまんなか。輪の正面は+z。机の上に置く
- 動き: 右の船を y だけ下げるとき、`right` を-y、`left` を+y 動かす。輪は y÷0.06 だけ回す。糸（`right-string`・`left-string`）は、輪の高さ0.45 m から船の上までの長さに、y の向きで伸び縮みさせる
- 注意: 値 `hang` は、初めから船の高さをずらす値。動かすときは0のままにして、関節で動かす
- 近い物: 皿に載せて重さを比べるのは `props/scales`、棒のつりあいは `props/notchbeam`

`works/<作品名>/` に置くファイル。二そうが、ゆっくり入れかわる。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"../../src/things/boatbalance": ["boatbalance"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "scale": "=jointed(boatbalance({}, 1), { along: 1 })" } },
				["scene.add", "=scale.object"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "let": { "y": "=0.08 * Math.sin(t)" } },
							["scale.turn", "pulley", "=-y / 0.06"],
							{
								"set": {
									"scale.at('right').position.y": "=0.27 - y",
									"scale.at('left').position.y": "=0.27 + y",
									"scale.at('right-string').scale.y": "=(0.18 + y) / 0.18",
									"scale.at('left-string').scale.y": "=(0.18 - y) / 0.18"
								}
							}
						]
					}
				}
			]
		}
	]
}
```

- 台を濃い色にする: 値を `{ wood: "walnut" }` にする

<!-- 確かめた版 fbb386 -->
