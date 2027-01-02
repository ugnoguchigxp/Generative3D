# 仕分け箱（名札の枠が付いた青い小箱）

青く塗った小さな箱で、平らな蓋が閉じ、前に真鍮色の枠に入った白い紙の札がある。紙には何も書いていない。下の角に金具。幅24 cm、高さ16 cm。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 分類箱、書類箱、整理箱、カード箱、索引箱、名札付きの箱、ラベル付きの箱、小物入れ、文書箱、sorting box、file box、card box、index box
- 向く: 分けてしまうための箱を置いて見せる画
- 向かない: 人が蓋を開ける台本の場面は `props/chest`
- 置き方: 原点は底の中央。名札の枠が +z
- 値: `lid` を `none` にすると蓋の無い箱、`round` で丸い蓋になる。`front` を `plain` にすると名札の枠が消える
- 撮り方: front と斜め前で名札の枠が見える。後ろと横は青い板で、後ろには蝶番が二つある

`works/<作品名>/` に置くファイル。蓋を閉じた仕分け箱を一つ置く例。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/cardbox": ["cardbox"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["cardbox", {}] }] } } },
				["scene.add", "=it"]
			]
		}
	]
}
```

<!-- 確かめた版 d76504 -->
