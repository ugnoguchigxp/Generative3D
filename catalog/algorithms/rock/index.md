# 大きな岩と小石（花崗岩・玄武岩・砂岩・石灰岩・野石の5種）

平らな面で割れた岩を、石の種類を選んで地面に置く。一抱えの大岩を一つ、崩れて積み重なった岩、地面から顔を出した露頭、まき散らした小石の置き方がある。表面の斑や縞を描き込んだ写実寄りの絵柄で、影を落とし合う。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 岩、石、大岩、岩石、石ころ、小石、岩場、露頭、rock、rocks、boulder、stone
- 向く: 荒れ地や浜、庭に岩を配る画。岩の種類を見比べる理科の図
- 向かない: 台本で人が腰かける石は `props/sitstone`、抱えて運ぶ石は `props/fieldstone`。そびえる岩の山は `algorithms/mountain/index`
- 置き方: `ground` に地面の高さを返す関数を渡すと、石は傾きに沿って沈む。`at` が真ん中、`across` は単体なら差し渡しの m
- 並び方: `single` は1個、`heap` は積み重なり、`outcrop` は地面から出た露頭、`pebbles` は小石
- 形の数: 種類ごとに単体4つ、積み重なり3つの形を使い回す。大きさ、向き、濃さは置く所ごとに変わる
- 色: 赤茶などの別の色は、`standardRocks` の2つ目の引数に塗りを渡す
- 注意: 苔は付かない。底は開いているので、宙に浮かせない
- 撮り方: 斜め上からの寄りで、面の角と斑が分かる

| `rockForms` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `granite` | 花崗岩 | 御影石、みかげ石、granite | 角の丸くなった、明るく斑の入った塊 |
| `basalt` | 玄武岩 | 黒い岩、溶岩の岩、basalt | 角の鋭い、黒くて目の細かい塊 |
| `sandstone` | 砂岩 | 地層の岩、層の岩、sandstone | 柔らかい層がへこんだ、横縞の塊 |
| `limestone` | 石灰岩 | 白い岩、limestone | 水に丸く削られた、白っぽい塊 |
| fieldstone | 野石 | 丸い石、庭石、苔石、fieldstone | 長く転がって丸くなった、低い石 |

`works/<作品名>/` に置くファイル。花崗岩の大岩を一つと、まわりの小石を置く。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/random": ["randomOf"],
		"../../src/parts/rocks/scatter": ["scatter"],
		"../../src/parts/rocks/standard": ["standardRocks"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "同じ種なら、同じ石が同じ所に並ぶ" },
				{ "let": { "kind": "granite", "random": "=randomOf(7, 1)", "ground": "=() => 0" } },
				{ "let": { "big": "=scatter({ kind, random, ground, pattern: 'single', at: [0, 0], across: 2 })", "small": "=scatter({ kind, random, ground, pattern: 'pebbles', at: [0.4, 0.5], across: 5 })" } },
				{ "let": { "rocks": "=standardRocks([...big, ...small])" } },
				["scene.add", "=rocks.object"]
			]
		}
	]
}
```

- `"kind": "basalt"` にすると、黒くて角の鋭い岩になる。
- `"kind": "sandstone"` にすると、横縞の層のある岩になる。
- `pattern: 'single'` を `pattern: 'heap'` にすると、いくつもの塊が積み重なった岩の山になる。

<!-- 確かめた版 b50fd4 -->
