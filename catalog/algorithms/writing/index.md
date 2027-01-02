# 手書きの字、看板の印刷の字、立体の切り文字を作る道具

日本語の文を、チョークで1画ずつ書いた字、看板のように太さのそろった平らな字、厚みのある切り文字の形にする。
手書きの字は1画ずつ書かれて現れる。書く板や紙は作らない。大きさはメートルで、例は幅約3.5 m の見本板。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 文字、日本語の字、漢字、ひらがな、手書き文字、字を書く、字が書かれていく、筆跡、レタリング、立体文字、切り文字、handwriting、lettering、font
- 向く: 黒板や掲示の板に、言葉が1画ずつ書かれて現れる画。看板の字の書体や、手書きの字の乱れ方を見比べる画
- 向く: 店の名や題を、厚みのある立体の字にして床や台に据える画
- 向かない: 台本で黒板に字を書いて見せるなら `props/board`、題と名前の立体看板は `props/titlepiece`、英数字の立体の看板は `props/wordmark`
- 向かない: 読ませなくてよい紙の手紙は `props/letter`（字は読めない線）。字を刻む石そのものは `things/stele`
- 置き方: 字の原点は書く面の真ん中で、字の面は +z。板の少し手前に置く
- 手書き: `writing` に板の幅と高さ、字の高さ `size`、書き手 `hand` を渡す。入らない字は縮む。改行は `\n`、`[[ ]]` は別の色
- 看板の字: `printed` は1行か1列の平らな形。長い言葉は幅を詰めてから縮める
- 立体の字: `carved` の字ごとの輪郭に、`algorithms/solid` の `raised` で厚みを付ける
- 注意: 字のデータは読み込んでから渡す。データに無い字は「〓」になる。書き順は本来の順と違うことがある

| 値の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `neat` | ていねいな手書き | 丁寧な字、きれいな字、楷書の手書き、neat handwriting | 傾きのない横一線に整って並ぶチョークの字 |
| `quick` | 速い手書き | 普段の字、メモ書き、走り書き、quick handwriting | 丸みがあり、字の大きさと向きが少し揺れるチョークの字 |
| `scrawl` | なぐり書き | 殴り書き、乱筆、汚い字、急いで書いた字、scrawl | 右に傾いて行が右上がりになり、大きさがばらつく字 |
| `brush` | 筆の看板の字 | 筆文字、毛筆の字、墨書き、のれんの字、brush lettering | 1画の中で太さが変わる、端の丸い濃い字 |
| `round` | 丸い書体 | 丸文字、丸ゴシック、かわいい字、rounded font | どの画も同じ太さで、端が丸い字 |
| `heavy` | 太い書体 | 太字、太ゴシック、見出しの字、bold font | どの画も太く、端の角ばった濃い字 |
| `fine` | 細い書体 | 細字、細ゴシック、light font | どの画も細く、端の角ばった軽い字 |

`works/<作品名>/` に置くファイル。左の黒板に3通りの手書きが順に現れ、右の白い板に4つの書体の看板の字、手前に赤い立体の「開店」が立つ。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/writing": ["printed", "carved"],
		"../../src/algorithms/solid": ["solid", "raised", "meshOf"],
		"../../src/parts/writing/load": ["lettersFor"],
		"../../src/props/written": ["written"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "字のデータを読み込む。使う字をまとめて渡す" },
				{ "let": { "letters": { "$await": { "$": ["lettersFor", "neat", "本日開店筆の丸太細い"] } } } },
				{ "def": "plate", "takes": ["color", "wide", "x"], "do": [
					{ "let": { "it": "=new T.Mesh(new T.BoxGeometry(wide, 1.3, 0.04), new T.MeshStandardMaterial({ color, roughness: 0.9 }))" } },
					["it.position.set", "=x", 1, -0.022],
					{ "give": "=it" }
				] },
				["scene.add", "=plate('#2f4a3c', 1.9, -0.95)"],
				["scene.add", "=plate('#e9e6dc', 1.4, 0.8)"],
				{ "note": "黒板の手書き。面の真ん中 at、上の向き up、表の向き out を渡す" },
				{ "let": { "face": "=(hand, words, y, seed) => ({ at: [-0.95, y, 0], up: [0, 1, 0], out: [0, 0, 1], wide: 1.8, high: 0.4, with: 'chalk', ink: 'chalk-white', mark: 'chalk-yellow', wiped: 0, text: { words, hand, size: 0.2, runs: 'rows', from: 'middle', slant: 0, broad: 0.014, seed } })" } },
				{ "let": { "chalk": { "$": ["written", "=[face('neat', 'ていねいな字', 1.42, 1), face('quick', '速い手書きの字', 1, 2), face('scrawl', 'なぐり書きの字', 0.58, 3)]", { "placed": "=(v) => v", "turned": "=(v) => v" }] } } },
				{ "let": { "ready": { "$await": "=chalk.ready" } } },
				["scene.add", "=chalk.object"],
				{ "note": "看板の字は、三角形の平らな形をそのまま使う" },
				{ "let": { "ink": "=new T.MeshStandardMaterial({ color: '#23242a', roughness: 0.8 })" } },
				{ "for": "row", "of": [["brush", "筆の字の本日開店", 1.46], ["round", "丸い字の本日開店", 1.16], ["heavy", "太い字の本日開店", 0.86], ["fine", "細い字の本日開店", 0.56]], "do": [
					{ "let": { "flat": { "$": ["printed", { "words": "=row[1]", "type": "=row[0]", "high": 0.15, "most": 1.25 }, "=letters"] } } },
					{ "let": { "word": "=new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(flat.places.flatMap(([x, y]) => [x, y, 0]), 3)).setIndex(flat.index), ink)" } },
					["word.geometry.computeVertexNormals"],
					["word.position.set", 0.8, "=row[2]", 0.002],
					["scene.add", "=word"]
				] },
				{ "note": "立体の字。字の輪郭ごとに厚みを付ける" },
				{ "let": { "box": "=solid()" } },
				{ "for": "sign", "of": { "$": ["carved", { "words": "開店", "type": "heavy", "high": 0.34, "most": 1 }, "=letters"] }, "do": [
					{ "for": "drawing", "of": "=sign.drawings", "do": [["raised", "=box", "=drawing", [-0.05, 0.05], { "bevel": 0.008 }]] }
				] },
				{ "let": { "shape": "=meshOf(box)" } },
				{ "let": { "solidWord": "=new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(shape.position, 3)).setAttribute('normal', new T.Float32BufferAttribute(shape.normal, 3)).setIndex(Array.from(shape.index)), new T.MeshStandardMaterial({ color: '#b8402f', roughness: 0.5 }))" } },
				["solidWord.position.set", 0, 0.19, 0.5],
				["scene.add", "=solidWord"],
				{ "note": "set に0〜1を渡すと、そこまで書いた字になる" },
				{ "give": { "$fn": ["t"], "do": [["chalk.set", "=Math.min(1, 0.3 + t / 5)"]] } }
			]
		}
	]
}
```

- 立体の字の `"words": "開店"` を `"祝"` に、`"type": "heavy"` を `"brush"` にすると、筆の形の「祝」の字が立つ。
- 手書きの `slant: 0` を `slant: 10` にすると、どの行も右上がりになる。

<!-- 確かめた版 8e3bc5 -->
