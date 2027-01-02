# 歩道から撮るアメリカの街角

[リンデン通りの角](../examples/film/american-city/main.json)は食料品店を目印に、大通りと脇道が交わる4街区を撮る見本です。マンハッタン向けに作った [NYC の棟と地割](algorithms.md#nyc-のビル群algorithmsnyc)を使います。通りと店舗は架空です。全島のデータも外部の地図も読みません。

## まず見る

```sh
bun run film page examples/film/american-city/main.json
```

`verification-reports/theater/play.html#sample/american-city` をブラウザーで開きます。共通プレーヤーで76秒、無音です。章の名前から見たい場所へ移れます。

| 秒 | 見えるもの |
| --- | --- |
| 0〜16 | 交差点の全景、書店とパン屋の外壁工事、足場の下を通る歩道 |
| 16〜31 | 青果の値札と店の入口、角を曲がって見える屋台とオフィス |
| 31〜43 | ホットドッグの屋台、地下鉄の階段、通りの奥の尖塔 |
| 43〜57 | 横断歩道、レコード店のアーチ窓とバス停、向かいのカフェ |
| 57〜76 | 屋上、夕暮れの街角、雨の中で抜ける足場、夜のオフィスと店先 |

同じ構図で街並みを比べるには次の命令を使います。1行目は地区ごとの正面、交差点、店先、俯瞰、2行目は天気の比較です。3行目でビルの外観を昼夜で比較できます。左からオフィス、カフェの上階、レコード店の上階、屋上です。結果の一覧は `contact-1.webp` です。

```sh
bun run film contact examples/film/american-city/main.json --takes market,office,loft --at 0,4,8,12 --width 800
bun run film contact examples/film/american-city/main.json --takes day,evening,rain,night --at 7,15,33 --width 960
bun run film contact examples/film/american-city/main.json --takes facades,windows --at 0,4,8,12 --width 1120
bun run film contact examples/film/american-city/main.json --takes noSheds,sheds,afterDark --at 0,4,8,12 --width 1120
bun run film contact examples/film/american-city/main.json --takes street,lamplit --at 1,5,9,13 --width 1120
```

4行目は上段から工事前、工事中の昼、夜です。左から足場全体、書店前の通路、パン屋前の出口、大通り沿いの仮設屋根を同じ視点から比べられます。5行目は屋台、地下鉄入口、尖塔、レコード店を昼夜で比較します。

## 値を変える

[生成関数](../src/algorithms/american-city/index.ts)の入口は `americanCity(values, seed)` です。見本の地区別の設定は `takes` にあります。どの地区も角は食料品店で、隣の棟の間口や高さ、窓、材料が変わります。地区の比較用の見本では、道幅や店名も変えています。

| 値 | 省略時 | 変えられる範囲 |
| --- | --- | --- |
| `district` | `market` | 商店と集合住宅 `market`、オフィス街 `office`、格子窓の広い建物が続く `loft` |
| `avenue` | 28 | 大通りの壁から壁まで26〜40 m |
| `street` | 20 | 脇道の壁から壁まで20〜30 m |
| `sheds` | 2 | 歩道に設ける仮設屋根の上限。0で工事なし、1で脇道、2で条件が合えば大通りにも設置 |
| `cornerFloors` | 5 | 角の棟の階数。3〜6の整数 |
| `door` | 6 | 角から脇道に沿って戸口の中心まで3〜9 m |
| `shopName` | LINDEN MARKET | 店の二面に出す文字。28文字まで |
| `streetName`、`avenueName` | LINDEN ST、7 AVE | 交差点の標識。それぞれ18文字まで |

道幅には両側の歩道を含みます。角の店の間口12 m、奥行き18 m、戸口の幅1.48 mは共通です。種を変えると周囲の地割と棟や樹木が変わります。店名や通り名を変えても棟は動きません。時刻と天気は描画時に指定します。

周囲の棟では、通りに面した1階を間口に応じて[店先](../src/algorithms/american-city/row.ts)に分けます。`city.stores` はその位置、向き、幅などです。初期値で種41なら40区画で、24種類の店名を繰り返し使います。食料品店とその隣の3棟は別に作り込み、窓越しに棚や商品が見えます。

[`city.sheds`](../src/algorithms/american-city/sheds.ts) は通りごとの支柱や入口の位置、屋根の高さ、照明の間隔を持っています。脇道は角の次の1〜2棟を覆い、上に[外壁用の足場](../src/algorithms/american-city/scaffold.ts)を組みます。大通りはオフィスの玄関を避け、建物が歩道に接し、間口が8 m以上取れるときに白と青の仮設屋根を付けます。柱は入口の両側に置き、店に入る区間では車道側の筋交いも空けます。工事中は屋根と重なる街路樹や街灯を省きます。

周囲4街区の[建物](../src/algorithms/american-city/blocks.ts)には NYC の近距離用の形を使います。[外壁](../src/algorithms/american-city/upper.ts)の窓枠や非常階段を柱の間隔に合わせ、[屋上](../src/algorithms/american-city/roof.ts)では機械室と屋上の縁の間に給水塔、配管、空調機を納めます。窓の奥の壁や天井灯は[シェーダー](../src/parts/american-city/glsl.ts)で視線に合わせて描きます。外側の街区は軽い形のまま、壁面に窓や外装の継ぎ目を描きます。

初期の商店街では、レコード店が入る角の棟に鋳鉄風の柱とアーチ窓を使います。大通りと脇道の奥には、敷地の幅に合わせて段状に細くなる[2棟の塔](../src/algorithms/american-city/landmark.ts)が立ちます。街路樹にはケヤキ、カエデ、イチョウを使います。

[大通りの歩道](../src/algorithms/american-city/sidewalk.ts)では縁石を基準に屋台、自転車ラック、駐車料金機、地下鉄入口を置きます。駅名は `streetName` です。`subway(city.roads)` の寸法から、歩道と路面の開口、18段の階段、足元の高さを求めます。地下鉄は階段下の踊り場から通路が折れる所までです。

[路面](../src/parts/american-city/road.ts)は車窓と[アスファルトと側溝の描画](../src/parts/paths/asphalt.ts)を共用します。道幅に合わせて片側1〜3車線を取り、交差点の4方向に幅3.3 mの横断歩道を描きます。歩道の切り下げと白線には同じ位置と幅を使います。横断歩道にはタイヤが通る部分のかすれ、マンホールの周囲には工事で舗装を切り直した跡を描きます。歩行者信号は白い歩行マークと橙色の手を方向別に表示し、時間では切り替えません。

## 作品で使う

`works/<作品名>/main.json` から読む例です（[書き方](film-json.md)）。店を後ろに二人を撮る視点を使います。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/american-city/index": ["americanCity"],
		"../../src/stages/american-city/index": ["americanCorner"],
		"../../src/stages/american-city/plan": ["cornerPlan"]
	},
	"do": [
		{
			"let": {
				"values": { "door": 8, "shopName": "WESTSIDE", "street": 22 },
				"hour": { "time": "evening", "weather": "clear" }
			}
		}
	],
	"film": {
		"duration": 5,
		"fps": 24,
		"size": [1920, 1080],
		"seed": 41,
		"create": {
			"$async": ["{ renderer, width, height, seed }"],
			"do": [
				{
					"let": {
						"plan": "=cornerPlan(americanCity(values, seed))",
						"stage": "=americanCorner(renderer, { seed, values })"
					}
				},
				["stage.resize", "=width", "=height", 1],
				["await stage.prepare", "=undefined", ["=hour"]],
				{
					"give": {
						"draw": {
							"$fn": ["{ time }"],
							"do": [["stage.draw", "=plan.shots.medium", "=time", "=hour"]]
						},
						"dispose": { "$fn": [], "do": [["stage.dispose"]] }
					}
				}
			]
		}
	}
}
```

店の正面と側面が出会う角を原点にして、上が +y、正面の外向きが +z、大通りへ向かう方向が +x です。歩道が高さ0 m、車道は −0.15 m で、横断歩道へ下りる斜面を含めた高さは [`heightAt(city.roads, x, z)`](../src/algorithms/american-city/street.ts) で求められます。

- [`cornerPlan(city)`](../src/stages/american-city/plan.ts) の `marks` は、脇道の `approach`、戸口の `shop-door` と `shop-window`、曲がり角の `corner`、横窓の前の `avenue` です。`ways` は5点を結ぶ10通りの道です。店の前に24 m、曲がった先に8 mを取っています。
- `shots` には全景 `wide`、戸口 `medium`、俯瞰 `above`、店に向かう `along`、大通りの先を見る `turn`、交差点から店を振り返る `reverse` があります。
- `city.entrance` は敷居の中心、外向き、幅です。`city.walk` は歩けるように空けた2本の帯、`city.props[].occupied` は取り付けた向きを反映した小物の範囲です。
- [店先](../src/algorithms/american-city/fronts.ts)と[歩道](../src/algorithms/american-city/pavement.ts)には14種類の GLB を配置します。消火栓・信号灯・歩行者信号2種は `bun scripts/american-city.ts` で作り直し、形の検査を通った物だけが [部品のフォルダ](../src/parts/american-city/assets/) に入ります。青果箱、街灯、植木鉢、カフェのテーブルなど10種は既存の部品です。

この舞台は店の外から撮る範囲に絞っています。ガラスの奥には陳列棚と照明があります。店内への移動、車や群衆、街全体の GLB 出力は含みません。テーマやメニュー、台本用の舞台一覧には追加していません。
