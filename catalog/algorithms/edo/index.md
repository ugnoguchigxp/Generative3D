# 江戸の町並み（商家の通り、紙問屋と呉服店、裏長屋、火の見櫓）

土の通りの両側に、瓦屋根の町家と暖簾の店が向かい合い、幟、行灯、桶が並ぶ。店の裏には井戸端と長屋の列が続く。
江戸後期の日本橋や京橋を参考にした架空の町人地で、木の色と紺の瓦の写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 江戸の町並み、江戸の町、お江戸の通り、時代劇の町、城下町の商店街、町人地、商家の通り、長屋の町、Edo town、Japanese period street
- 向く: 時代劇の表通りを低い目線で見せる画。紙や反物の店先を寄りで見せる画。裏長屋まで含めた町を俯瞰する画
- 向かない: 台本の舞台は、赤い太鼓橋の掘割が `stages/edo-canal`、屋台の並ぶ祭りの広場が `stages/festival-square`
- 置き方: 通りは x 方向で、原点が通りの中央、地面が y = 0。店は通りの両側で向かい合い、奥に長屋の列がある
- 値: `long` は通りの長さ36〜96 m、`road` は道幅5〜14 m、`frontage` は中央の店の間口8〜12 m、`lane` は路地の幅
- 目印: 敷地の `landmark` に watch、shrine、kura を入れると、火の見櫓と番屋、稲荷の鳥居、白壁の土蔵が建つ。その敷地の店は外す
- 店の品: 店の `trade` を produce や soba に書き換えると品が替わる。歩き続ける町 `algorithms/japan-streets/index` は初めから混じる
- 中と周り: 店と家の中には入れない。人は置かない。通りの両端は突き当たりの建物で閉じる
- 描き方: `src/places/edo` の `makeEdoScene` に `daylight` の反射を渡して描くと、水たまりに店先が映る
- 撮り方: 低い目線で通りの奥へ向けると幟と火の見櫓が入る。店の向かいから寄ると品物、高い所からは長屋の屋根の列が撮れる
- 近い物: 1棟ずつの家は `algorithms/japanese-house/index`

| `district` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `market` | 商いの町 | 商店街、問屋街、商人の町、merchant district | 暖簾と幟を出した二階建ての店が、通りの両側に並ぶ |
| `craft` | 職人の町 | 職人町、住まいの通り、静かな町、craftsmen's quarter | 戸を閉じた格子の家と平屋が増え、幟の店が少ない |

| `focus` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `paper` | 紙問屋 | 紙屋、和紙の店、paper merchant | 暖簾の下の台と棚に、白い紙の束を積む |
| `silk` | 呉服店 | 呉服屋、反物屋、着物の生地の店、kimono shop | 色とりどりの反物を棚に並べ、布の端を台から垂らす |
| `closed` | 戸を閉じた家 | しもた屋、閉まった店、格子戸の町家、closed townhouse | 格子戸を閉めた家の前に、桶と鉢植えの竹を置く |

| 目印の `landmark` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `watch` | 火の見櫓と番屋 | 火の見櫓、半鐘の櫓、番小屋、fire watchtower | はしごの付いた高い木の櫓が、屋根の上へ突き出る |
| shrine | 稲荷の鳥居 | 稲荷神社、お稲荷さん、赤い鳥居、Inari shrine | 朱の鳥居の奥に小さな社、脇に石灯籠と木が立つ |
| `kura` | 白壁の土蔵 | 蔵、お蔵、倉庫の蔵、storehouse | 白い漆喰の壁に、大きな木の扉と格子窓が付いた二階建て |

| 店の `trade` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `produce` | 八百屋 | 青物屋、野菜の店、greengrocer | 段の台に野菜のかごを並べる |
| `rice` | 米屋 | 米問屋、米俵の店、rice dealer | 店先に米俵と箱を積む |
| `sake` | 酒屋 | 酒問屋、造り酒屋、酒樽の店、sake shop | 酒樽を積み、軒に緑の杉玉を下げる |
| `pottery` | 瀬戸物屋 | 焼き物屋、器の店、陶器屋、pottery shop | 棚に白と藍の壺や鉢を並べる |
| umbrella | 傘屋 | 和傘の店、唐傘屋、umbrella shop | 開いた和傘を表に向けて並べる |
| `soba` | 蕎麦屋 | そば屋、麺の店、飯屋、soba shop | 赤い敷物の長い腰掛けと台に、器が並ぶ |

`works/<作品名>/` に置くファイル。商いの町を丸ごと置き、火の見櫓を1つ建てる。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/edo": ["edoStreet"],
		"../../src/places/edo/scene": ["edoModels", "makeEdoScene"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plan": { "$": ["edoStreet", { "district": "market", "focus": "paper" }, 7] } } },
				{ "note": "火の見櫓は edoStreet だけでは建たない。表通りの北側の敷地を1筆選び、店と看板の灯りを外して目印を入れる" },
				{ "let": { "lot": "=plan.lots.filter((it) => it.face === 1 && it.centre !== 0).sort((a, b) => Math.abs(a.centre - 10) - Math.abs(b.centre - 10))[0]" } },
				{ "set": { "lot.landmark": "watch", "lot.shops": [], "lot.props": "=lot.props.filter((p) => p.name === 'edo-bucket' || p.name === 'edo-pail')" } },
				{ "note": "反物、紙包み、桶、提灯は GLB。読んでから町に渡す" },
				{ "let": { "urls": {
					"edo-paper": { "$asset": "../../src/parts/edo/assets/edo-paper.glb" },
					"edo-silk": { "$asset": "../../src/parts/edo/assets/edo-silk.glb" },
					"edo-pail": { "$asset": "../../src/parts/edo/assets/edo-pail.glb" },
					"edo-bucket": { "$asset": "../../src/parts/edo/assets/edo-bucket.glb" },
					"edo-lantern": { "$asset": "../../src/parts/edo/assets/edo-lantern.glb" }
				}, "files": {} } },
				{ "for": "name", "of": "=Object.keys(urls)", "do": [{ "set": { "files[name]": { "$await": "=new T.FileLoader().setResponseType('arraybuffer').loadAsync(urls[name])" } } }] },
				{ "let": { "town": { "$": ["makeEdoScene", "=plan", { "$await": { "$": ["edoModels", "=files"] } }] } } },
				{ "note": "小物の細かさは目の位置で決まるので、一度呼んで並べる" },
				["town.update", "=new T.Vector3(0, 1.6, 0)"],
				{ "note": "地面の上の面が y = 0 なので、床と重ならないように少し持ち上げる" },
				{ "set": { "town.buildings.position.y": 0.4 } },
				["scene.add", "=town.buildings"]
			]
		}
	]
}
```

- `"focus": "paper"` を `"focus": "silk"` にすると、中央の紙問屋が呉服店になる。
- `"district": "market"` を `"district": "craft"` にすると、戸を閉じた家が増えて静かな通りになる。
- `"lot.landmark": "watch"` を `"lot.landmark": "shrine"` にすると、火の見櫓の場所が稲荷の鳥居になる。

<!-- 確かめた版 f65099 -->
