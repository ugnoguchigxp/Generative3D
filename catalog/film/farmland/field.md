# 広さ・水位・作物の密度を指定できる田畑

土を盛った畦が、浅い水を張った水田や、畝に葉が広がる畑を囲む。稲と甘蔗は細い葉と茎が風で揺れ、甘藷は畝を覆うように枝葉が広がる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 田んぼ、水田、田園、畑、農地、畦、畑の畝、水稲、稲の株、稲の苗、甘蔗、さとうきび、甘藷、休耕、麦畑、トウモロコシ畑、rice paddy、crop rows
- 向く: 水田と畑を同じ画に入れる。三年輪作の前後で、同じ畦を目印に作物を見比べる。
- 向かない: 人が土の道を歩く台本には `stages/farmland`。水を通す板と護岸を寄って見せる場合は `film/farmland/irrigation` も置く。
- 置き方: `fieldPlan` に畦の内側の幅 `wide` と奥行き `deep` を渡す。単位はメートル。原点は田の土面の中心。`at` は XZ の位置、`turn` は Y 軸まわりの角度、bed は土面の高さ。畦は内側の寸法から外に伸びる。
- 使い方: `cultivate` の `object` を場面に置き、`at` に秒と状態の番号を渡す。`at` の第3引数で水深と育ち具合を上書きできる。
- 加減: `row` と `spacing` は条間と株間、`density` と `growth` は0〜1。`scale` で株全体の大きさを変える。
  `waterDepth` は土面からの高さで、0 は水面なし。`bank` は天端の幅 `wide`、高さ `high`、高さ1に対する法面の水平長 `slope`。
- 株の形: 作物ごとの `form` を指定する。長さの値は育ち切った株のメートル値で、`growth` と `scale` を掛ける前の寸法。
- 既存の作物: 麦やトウモロコシの模型は sownRows が返す各株の位置に置ける。列間、株間、密度を変えて、同じ畝に沿って並べる。
- 撮り方: 真上に近い角度では畦と畝の並びが見える。引きは close を false にし、近くの一枚で映り込みを見せるなら reflection を使う。
- 水口の寄り: 苗を除く範囲を plantFilter で選ぶ。映り込む水面に wakes を渡すと、苗のそばに水口の波紋が立つ。

| `kind` | 姿 | 株の形 `form` |
| --- | --- | --- |
| `rice` | 細い葉が根元から数枚広がる苗 | 葉の高さ `leafHeight` と幅 `leafWidth`、分げつ数 `tillers`、葉の張りの倍率 `spread` |
| cane | サトウキビ（甘蔗）の茎に帯状の節があり、細長い葉が弓なりに垂れる | 茎の高さ `stalkHeight`、直径 `stalkDiameter`、茎の本数 `stalks` と節数 `nodes`、葉の長さ `leafLength` と幅 `leafWidth` |
| `sweet-potato` | 地面を這うつると畝を覆う先の尖った甘藷の葉 | つるの数 `vines`、長さ `vineLength`、葉の高さ `leafHeight`、長さ `leafLength`、幅 `leafWidth`、つる1本の葉の数 `leavesPerVine` |
| `fallow` | 株のない土の畝。畝の両端は土面へ低くなる |  |

`works/<作品名>/` に置く例。浅く水を張った田と甘藷の畑を並べる。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/farmland": ["fieldPlan"],
		"../../film/farmland/field": ["cultivate"]
	},
	"gives": ["placed"],
	"do": [{
		"def": "placed", "takes": ["scene"], "do": [
			{ "let": {
				"rice": "=cultivate(fieldPlan({wide:5.6,deep:7.8,at:[-3.25,0]}),[{kind:'rice',waterDepth:.08,row:.24,spacing:.24,scale:.8,form:{leafHeight:.34,leafWidth:.013,tillers:2}}],49)",
				"roots": "=cultivate(fieldPlan({wide:5.6,deep:7.8,bed:.37,at:[3.25,0],bank:{wide:.18,high:.28,slope:.45}}),[{kind:'sweet-potato',density:.75,form:{vines:3,vineLength:.32,leafWidth:.13}}],61)"
			} },
			["scene.add", "=rice.object", "=roots.object"],
			{ "give": { "$fn": ["t"], "do": [["rice.at", "=t"], ["roots.at", "=t"]] } }
		]
	}]
}
```

<!-- 確かめた版 90308d -->
