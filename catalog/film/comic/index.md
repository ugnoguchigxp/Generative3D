# 漫画の効果線や漫符を出す（集中線・流線・動線・震え線・汗など）

顔の横に短い線がぱっと開く。物がぶつかった瞬間には長短の線が接点から広がり、注目させたい物には画面の縁から細い線が集まる。線の伸び方と消え方を別々に決められる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: マンガ、漫画的表現、漫画表現、漫符、気付き、ハッとする、ひらめき、驚き、リアクション、びっくり線、衝突、インパクト、放射線、視線誘導、manga、comic effects、notice、impact lines、focus lines、流線、スピード線、動線、軌跡、震え線、汗、涙、怒り、きらめき、落胆、めまい、疑問、motion trail、comicTrack、film/comic/index
- 向く: フクロウが星に気づくとき、驚く顔に三本線を追従させる。星がベルに当たる一瞬を強調する。呼び鈴の上で止まった星に視線を戻す。球の後ろに動線を残す。顔と字幕を避けて汗や疑問の印を置く
- 向かない: 一枚絵の集中線を作って繰り返し使うなら、計算した形を保存して描ける `parts/comic/index`
- 置き方: 標準は横1.6 m、縦0.9 m の紙。描画先の中心が原点、右と上が正。縦横比が違う絵でも紙の比率を保って中央に収める。動く対象は毎コマ、画面に映る位置を渡す
- 時間: 開始を含み、終了の番号で消える。下絵を毎コマ描き直し、その上に線を重ねる
- 注意: 気づきには顔の中心とこめかみの別々の位置か、外向きの角度が要る。三本線の一部が枠からはみ出すと印全体が消える
- 字幕: 字幕や目の範囲を指定すると、衝撃線と集中線はその周りを空ける。気づきの線が保護範囲にかかるときは印全体を隠す
- 作例: [星と呼び鈴の三場面](../../../examples/film/comic/main.json)、[球の動線](../../../examples/film/comic/motion.json)、[漫符の一覧](../../../examples/film/comic/marks.json)、[値の変え方](../../../docs/comic.md)

| 値 `recipe` | 初期の形 | どこを空けるか |
| --- | --- | --- |
| `notice` | こめかみから外へ3本 | 外半径 `size` の32% |
| `impact` | 上向きに長短交互の7本 | 外半径 `size` の25% |
| `focus` | 24束、各3本 | `hole` に横と縦の半径を指定 |
| `speed`、`trail`、`shiver` | 平行線、過去の軌跡、輪郭外の弧 | 字幕などは `reserved`、動線の先と対象の間は `clearance` |
| `sweat`、`tear`、`anger`、`star`、`gloom`、`dizzy`、`question`、`exclaim` | 汗、涙、怒り、星、落胆、めまい、疑問、驚き | `prepare` で全表示期間を調べ、顔や字幕を避ける位置を選ぶ |

右へ動く顔の横に、毎秒24コマの20〜27コマ目だけ気づきの印を出す。番号は0から数える。例では絵をカメラに向く板に貼る。

```json
{
	"format": "film",
	"needs": { "three": ["* as T"], "../../film/comic": ["comicTrack"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"cue": {
							"$": [
								"comicTrack",
								{
									"version": 1,
									"seed": 73,
									"cues": [
										{
											"id": "see",
											"recipe": "notice",
											"target": "temple",
											"from": 20,
											"until": 28,
											"enter": 2,
											"leave": 2,
											"size": 0.2,
											"set": { "width": 0.028 },
											"paint": { "ink": "#ffe1a0" }
										}
									]
								}
							]
						}
					}
				},
				{ "let": { "paper": { "$": ["document.createElement", "canvas"] } } },
				{ "set": { "paper.width": 800, "paper.height": 450 } },
				{ "let": { "c": { "$": ["paper.getContext", "2d"] } } },
				{ "let": { "map": "=new T.CanvasTexture(paper)" } },
				{ "set": { "map.colorSpace": "=T.SRGBColorSpace" } },
				{
					"let": { "card": "=new T.Sprite(new T.SpriteMaterial({ map, sizeAttenuation: false }))" }
				},
				{ "set": { "card.position.y": 1 } },
				["card.scale.set", 0.8, 0.45, 1],
				["scene.add", "=card"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "let": { "x": "=0.18 * t - 0.36", "cx": "=400 + 500 * x" } },
							{ "set": { "c.fillStyle": "#253b50" } },
							["c.fillRect", 0, 0, 800, 450],
							{ "set": { "c.fillStyle": "#edb778" } },
							["c.beginPath"],
							["c.arc", "=cx", 225, 100, 0, "=2 * Math.PI"],
							["c.fill"],
							{ "set": { "c.fillStyle": "#253b50" } },
							{ "for": "dx", "of": [-22, 44], "do": [["c.fillRect", "=cx + dx", 199, 14, 34]] },
							[
								"cue.draw",
								"=c",
								"=Math.floor(t * 24)",
								{ "temple": { "at": ["=x + 0.17", 0.13], "face": ["=x", 0] } }
							],
							{ "set": { "map.needsUpdate": true } }
						]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 0d717f -->
