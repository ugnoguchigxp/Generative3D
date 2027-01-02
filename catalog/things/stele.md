# 字を彫る石。立てた石碑か、壁にはめる額

上がななめに欠けた、背の高い自然の石の板。前だけが平らで、低い石の台に立つ。高さ2.4 m。もう一つの形は、ふちのある横長の石の額で、トンネルの入口の上などにはめる。石には何も書かれていない。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 石碑、記念碑、慰霊碑、碑文、扁額、句碑、銘板、stele、monument、memorial、tablet
- 向く: 人が石碑の前で足を止める画。石に刻んだ字を寄って読ませる画。トンネルの入口の上に字の額をはめる画
- 向かない: 四角くみがいた今の墓石
- 置き方: `slab` の原点は地面の上で、石のまんなか。字の面は+z を向く。`panel` は壁の前に、字の面を+z にして置く
- 字: `film/engraved` で作った面を、`faces[0].at` から少し前（+z へ5 mm）に置く。字は台本の側で渡す
- 注意: 実在の碑に、確かめていない人の名前を刻まない
- 近い物: 段の上に立つ、とがった石柱や玉の載る記念碑は `src/things/monument`。石を積んだ墓は `props/cairn`

`works/<作品名>/` に置くファイル。石碑だけを置く。このまま動く。字の入れ方は[石碑の場所](../../works/uphill-boat/gate.json)にある。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"../../src/things/stele": ["stele"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "stone": "=jointed(stele({}, 1), { along: 1 }).object" } },
				["scene.add", "=stone"]
			]
		}
	]
}
```

- 壁にはめる額にする: 値を `{ kind: "panel", wide: 3, high: 0.9, deep: 0.2 }` にする

<!-- 確かめた版 b83433 -->
