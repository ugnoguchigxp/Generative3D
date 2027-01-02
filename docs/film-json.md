# 作品を JSON で書く

3D映像の作品は、`works/<作品名>/` に JSON で書く。台本、カット、時刻表、声の行、音の一覧まで、全部 JSON（利用者の決定、2026-12-30）。写して始めるのは[コーヒーのマグ](../examples/film/cup/main.json)か [DNA](../examples/film/dna/main.json)。効果やカメラの組み方は[見本の一覧](film.md#見本を作品にする)から選んで読む。見本も同じ形の JSON。

スクリプトと試験から作品の値を使うときは、[`readPart`](../scripts/film/json/source.ts) で読む。`const { beats } = await readPart<Timing>("works/pascal/timing.json")`。`readPart` は Bun で動く。スクリプトが測った値は、[`keepPart`](../scripts/film/json/keep.ts) で作品の JSON に書く。

プログラムで書けることは、全部書ける。JSON は命令の構造をそのまま表し、撮影や再生の前に1対1で JavaScript に直されるので、描く速さも変わらない。人物、場所、物、曲の下げ方のように共通で使う部品は、これまでどおり `film/`・`src/`・`scripts/` の TypeScript にあり、JSON から名前で呼ぶ。部品の説明にあるコードの例は、`import` のファイルと名前を `needs` に、呼び出しを `do` に置き換える。

既存の台本 JSON（`scripts/play/tales/*.json`、[説明](play.md)）は別の形で、これまでどおり使う。その[音の台帳](../.claude/skills/theater-tale/sound.md#台帳を書く)は、この形の JSON で書く。

- [ファイルの分け方](#ファイルの分け方)
- [1つのファイル](#1つのファイル)
- [値](#値)
- [手順](#手順)
- [確かめる](#確かめる)
- [声と音](#声と音)
- [前からの36作の声と音](#前からの36作の声と音)

## ファイルの分け方

| ファイル | 中身 |
| --- | --- |
| `main.json` | 映像そのもの。`film` に秒数、fps、寸法、種、`create` を書く。形は [film/types.ts](../film/types.ts) の `Film` |
| `episode.json` | シアターのエピソードの題名と場面の一覧。`episode` を渡す。形は [film/episode.ts](../film/episode.ts) の `Episode` |
| `script.json` | 台詞と場面 |
| `cast.json` | 配役。役の ID をキーにした[人物指定](../.agents/skills/film-cast/SKILL.md#最初の人物指定)だけのデータ |
| `voices.json` | 声の行。`lines` を渡す。[声と音](#声と音) |
| `timing.json` | 声の長さから決まる時刻表 |
| `sound.json` | 効果音、BGM、声の入る時刻。[声と音](#声と音) |
| `lengths.json` | 声の長さと口の動き。`mix.ts` が書くので、手で直さない |

このほかは、舞台、芝居、カットなどに好きに分ける。1ファイルが500行を超えたら分ける。最小の見本は [examples/film/cup/main.json](../examples/film/cup/main.json)（マグにカメラが寄る3秒）。写したら `../../../` を `../../` に直す。

## 1つのファイル

```json
{
	"format": "film",
	"needs": {
		"three": ["Group", "Mesh", "* as T"],
		"../../film/ease": ["smooth"],
		"./cast.json": ["default as roles"]
	},
	"gives": ["boat", "SPEED"],
	"do": [
		{ "note": "舟は毎秒1.2 m で進む。" },
		{ "let": { "SPEED": 1.2 } },
		{
			"def": "boat",
			"takes": ["scene", "{ long = 6 }"],
			"do": [
				{ "let": { "hull": "=new Mesh(new T.BoxGeometry(long, 0.6, 1.6))" } },
				["scene.add", "=hull"],
				{ "give": { "$fn": ["t"], "do": [{ "set": { "hull.position.x": "=t * SPEED" } }] } }
			]
		}
	]
}
```

- `format` は必ず `"film"`。これの無い JSON は、`cast.json` のようなデータとして扱う。
- `needs` は、読むファイルと、そこから取る名前。`"名前"`、`"元の名前 as 別名"`、`"* as T"`、データの JSON は `"default as 名前"`。相対パスはこのファイルから数え、部品は拡張子を付けず、データは付ける。読めるのは、このリポジトリのファイルと three だけ。
- `gives` は、ほかのファイルに渡す名前。`passes` は `needs` と同じ形で、ほかのファイルの名前をそのまま渡す（全部なら `["*"]`）。
- `do` は上から順に行う手順。
- `film` は映像そのもの。`main.json` にだけ書く。

## 値

数、真偽、`null`、並び、項目の表は、JSON のまま書く。文字は、**`=` で始まれば式**、そうでなければその文字。`=` で始まる文字そのものは `'` を頭に付ける（`"'=x"`）。

式には、計算、比較、`a ? b : c`、関数の呼び出し、`new`、`[…]`、`{…}`、`` `${x}` ``、`(x) => 式` が書ける。`{ }` の中に手順のある関数は、式ではなく `$fn` で書く。短い式は1つの文字列に、長い表や関数は JSON の形に開く。式の中にことば（`//`）は書けないので、`note` に書く。

| 書き方 | 意味 |
| --- | --- |
| `"=size * 2"` | 式 |
| `"=...items"`、`{ "...": "=base" }` | 並びや表に、別の物の中身を並べる。1つの表に2つ以上なら `"...1"`、`"...2"` |
| `{ "$asset": "./sea.webp" }` | このファイルから見た素材の場所。共通プレーヤーの素材として内容ごとに一度だけ保存する |
| `{ "$": ["make", 1, "=x"] }` | `make(1, x)`。`"new Mesh"`、`"await load"` も書ける |
| `{ "$then": ["=list", [".map", "=f"], ".length"] }` | 前の値に続けて呼ぶ |
| `{ "$run": "=make(a)", "with": [1] }` | 値になっている関数を呼ぶ |
| `{ "$fn": ["t", "{ x = 1 }"], "do": […] }` | 関数。1つの値を返すだけなら `do` の代わりに `"give": 値`。`$async`、`$gen` もある |
| `{ "$if": "t > 3", "then": 値, "else": 値 }` | どちらかの値 |
| `{ "$await": 値 }` | 終わるまで待った値 |
| `{ "$&&": [a, b] }` | 値どうしの計算。`$\|\|`、`$??`、`$+`、`$-`、`$*`、`$/`、`$===`、`$<`、`$!` など |

表の中の関数に `"method": true` を付けると `this` が使え、`"getter": true` は読むたびに求める値になる。

```json
{
	"format": "film",
	"gives": ["lamp"],
	"do": [
		{
			"let": {
				"base": { "color": "#ffdca8", "strength": 2 },
				"lamp": {
					"...": "=base",
					"places": [
						[0, 2.4, 0],
						[3, 2.4, 0]
					],
					"label": "机の明かり",
					"strengthAt": {
						"$fn": ["t"],
						"give": "=base.strength * Math.min(1, t / 0.4)"
					}
				}
			}
		}
	]
}
```

使える名前は、自分で作った名前、`needs` で取った名前と、`Math`、`Array`、`Object`、`Map`、`Set`、`Promise`、`Float32Array`、`document`、`Path2D`、`Image` などの決まった物だけ（[一覧](../film/json/module.ts)）。`document` は `document.createElement` だけ。今の時刻（`Date.now()` や、日付を渡さない `new Date()`）、`Math.random`、通信、`window` は使えない。同じ秒が、いつも同じ絵になるようにするため。乱数は `src/algorithms/random.ts` の `randomOf(種, 番号)` を `needs` で取る。

## 手順

| 書き方 | 意味 |
| --- | --- |
| `["scene.add", "=boat"]` | 呼ぶ |
| `{ "let": { "x": 1, "{ a, b }": "=both" } }` | 名前を作る。上から順に決まる |
| `{ "set": { "x": 2, "boat.position.y +": "=rise" } }` | 書き換える。`"名前 +"` は足し込む。`"of": 値` を付けると、その値の項目を書き換える |
| `{ "def": "名前", "takes": […], "do": […] }` | 名前のある関数。`async`、`gen` もある |
| `{ "give": 値 }` | 関数の答え |
| `{ "if": "t > 3", "do": […], "else": […] }` | 分かれ道。条件は式なので `=` は要らない（付けてもよい） |
| `{ "for": "item", "of": 値, "do": […] }` | 1つずつ。`"for": "i", "from": 0, "below": 8` は0から7まで、`below` の代わりの `to` はその数まで。キーは `in` |
| `{ "loop": "let i = 0", "while": "i < 9", "then": "i += 2", "do": […] }` | 進み方を決めて繰り返す。`{ "while": 条件, "do": […] }` もある |
| `{ "choose": "kind", "cases": [{ "is": "sea", "do": […, "break"] }, { "do": […] }] }` | 種類で分ける。`is` の無い物は、それ以外 |
| `"break"`、`"continue"` | 繰り返しを抜ける、次へ進む |
| `{ "try": […], "catch": "error", "do": […], "finally": […] }` | 失敗したとき、最後に必ず |
| `{ "fail": "=new Error(\"…\")" }` | 止める |
| `{ "run": 値 }` | 値を求めるだけ |
| `{ "class": "Pen", "of": "Base", "members": […] }` | クラス。中身は `{ "field": …, "is": 値 }`、`{ "constructor": "constructor", "takes": […], "keeps": […], "do": […] }`（`of` があれば `do` で `["super", …]` を呼ぶ）、`{ "method": … }`、`{ "get": … }`、`{ "sets": … }` |
| `{ "note": "…" }` | 読む人へのことば。何も起きない。決めた理由を書く |

書き方の元は [film/json/form.ts](../film/json/form.ts)（Zod）。

## 確かめる

```sh
bun run film validate works/<作品名>/main.json
bun run film frame works/<作品名>/main.json --at 1.5
bun run film contact works/<作品名>/main.json --at 0,1.5 --last
bun run film page works/<作品名>/main.json      # 共通プレーヤーの作品データとリンク
```

知らない書き方、無い名前、閉じていない式は、描く前に、ファイルと場所を添えてまとめて出る。

```text
works/tea/stage.json
do[2].let.table：「hight」という名前がありません（hight / 2）
```

`do[2]` は `do` の3つ目。関数の引数の数や種類の違いは、描いてみるまで分からない。TypeScript の型検査は JSON には効かないので、部品の引数は元のファイルの型を読んで合わせ、作った所を `frame` で必ず描く。

## 声と音

声の行と、鳴らす物の一覧を JSON で渡すと、共通の命令が録音から音合わせまでする。

1. `voices.json` で `lines` を作る。`readers` の声の名前は [theater-voices.json](../scripts/sound/theater-voices.json)、`dictionary` は表記と読み。

```json
{
	"format": "film",
	"needs": {
		"../../scripts/film/lines": ["linesOf"],
		"./script": ["said"]
	},
	"gives": ["lines"],
	"do": [
		{
			"let": {
				"lines": {
					"$": [
						"linesOf",
						{
							"kept": { "$asset": "./voices/" },
							"said": "=said",
							"readers": { "語り": "young-woman-calm", "先生": "man-calm" },
							"dictionary": { "管": "くだ" }
						}
					]
				}
			}
		}
	]
}
```

`said` は `{ id, text, who }` の並び。`who` が無ければ「語り」が読む。

2. `bun scripts/sound/fill.ts works/<作品名>` が声を録り、読みを照合する。照合だけなら `bun scripts/film/lines.ts works/<作品名> reads`。
3. `bun scripts/film/mix.ts works/<作品名> --lengths` が、声の前後の無音を除いた長さと口の動きを `lengths.json` に書く。`timing.json` は、これを `"./lengths.json": ["default as lengths"]` で読み、`{ seconds, levels, shapes }` から行の始まりと尺を決める。録る前は、字数から見積もる。
4. `sound.json` に、尺、声の入る時刻、鳴らす物を書く。

```json
{
	"format": "film",
	"needs": { "./timing": ["beats", "duration", "on"] },
	"gives": ["beats", "duration", "sounds", "made"],
	"do": [
		{
			"let": {
				"sounds": [
					{ "file": { "$asset": "./music/title.mp3" }, "at": 0, "long": 5, "music": true },
					{
						"file": { "$asset": "./fx/wind.mp3" },
						"at": 5,
						"long": "=duration - 5",
						"loops": true,
						"peak": 0.03,
						"fades": [1, 1]
					},
					{ "file": { "$asset": "./fx/glass.mp3" }, "at": "=on(\"1-3\") - 0.1", "peak": 0.2, "pan": 0.3 }
				],
				"made": [
					{ "file": { "$asset": "./music/title.mp3" }, "of": "moonlight", "seconds": 8 },
					{ "file": { "$asset": "./fx/wind.mp3" }, "of": "wind", "seconds": 30 }
				]
			}
		}
	]
}
```

   - `beats` は `{ id, from, scene }` の並び。`id` は台詞の ID、`from` は声の始まる秒。
   - `sounds` の `at` は映像の秒、`long` は鳴らす秒、`peak` は一番大きい所（1まで）、`fades` は全体の出だしと終わりの秒、`pan` は −1 が左で 1 が右、`rate` は速さと高さ、`offset` は音源の途中から取る秒。`music` を付けた物は BGM の大きさにそろう。`loops` は `long` のあいだ、重ねながら繰り返す。
   - `made` は、Csound のプロジェクトに作らせる曲と効果音。`of` はそこでの名前。要らなければ書かない。

5. `bun scripts/film/mix.ts works/<作品名> --music <Csound のプロジェクト>` が `made` のうち無い物を作る。
6. `bun scripts/film/mix.ts works/<作品名>` が全部を1本にし、`verification-reports/film/<作品名>/mix.mp3` に置く。声のあいだ、ほかの音は声の7分の1まで下がる。声の重なり、1秒に満たない場面の間、音割れ、尺の違いがあれば止まる。
7. `bun run film page works/<作品名>/main.json` で作品データを更新し、表示されたリンクを共通プレーヤーで開く。作品別の HTML は作らない。

足りない機能は、作品の側で補わず、[mix.ts](../scripts/film/mix.ts) と [lines.ts](../scripts/film/lines.ts) に足して全作で使う。

## 前からの36作の声と音

2026-12-30 に絵と台本を JSON に写した36作のうち、[現在も残る34作](../scripts/film/json/older.ts)は、声と音だけ専用のスクリプトを使う。`scripts/<作品名>/` か `scripts/film/<作品名>/` にある（`rg --files scripts -g voices.ts` で探す）。これらを直すときだけ、下の表の「一覧の作品」の列に従う。

| すること | 一覧の作品 | ほかの作品 |
| --- | --- | --- |
| 声の行と読み上げ辞書を直す | `voices.ts` の `dictionary` | `voices.json` の `dictionary` |
| 読みを照合する | `bun scripts/<置き場所>/voices.ts reads` | `bun scripts/film/lines.ts works/<作品名> reads` |
| 声の長さと口の動きを測る | `cues.ts` か `lengths.ts` があれば、それ。無ければ `mix.ts` | `bun scripts/film/mix.ts works/<作品名> --lengths` |
| 曲を作る | `music.ts` か `score.ts` に、場面の番号を渡す | `sound.json` の `made` を直し、`mix.ts` に `--music` を付ける |
| 1本に合わせる | `bun scripts/<置き場所>/mix.ts` | `bun scripts/film/mix.ts works/<作品名>` |

録音は、どちらも `bun scripts/sound/fill.ts works/<作品名>`。
