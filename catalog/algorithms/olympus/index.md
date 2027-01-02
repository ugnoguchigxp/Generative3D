# オリュンポス　神々の都の館（ゼウス神殿、ヘラやポセイドンの館などギリシャ神話の十二神の神殿）

ギリシャ神話の神の館を1棟、前庭ごと組む。値は神の名で、ゼウスの宮殿とほかの11の館がある。
列柱に切妻屋根の神殿で、破風と軒の帯の色、前庭の飾りで持ち主が分かる。架空の都の建物で、大きさは m。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: オリンポス、オリンポス山、オリュンポス十二神、ギリシャ神話の神殿、神の宮殿、神々の住まい、列柱の神殿、Olympus
- 向く: ギリシャ神話の話で、神ごとの住まいを一つずつ見せる画。十二神を並べて、持ち物や役目の違いを説明する解説
- 向かない: 台本で机に載る神殿の模型なら `props/delphisteps`
- 置き方: 例は館の正面を +z へ向け、足元を y = 0 にして原点の近くに置く。大きさは m のまま
- 1館の取り出し方: 都の `pieces` から名前の合う物を取り、細かさを 2 にして形を作る
- 形に入らない物: 神像、木や花、火と灯り、滝は置き場所（`puts`）だけがある。神像の所は台座だけが残る
- 撮り方: 斜め前から引くと、屋根、列柱、前庭の飾りが入る。小さい館は庭が広く、建物が小さく写る
- 都の全体: 雲海、岩山、橋まで見せるには舞台 `src/stages/olympus` を使う。この例は館と前庭だけ
- 近い物: 古代ギリシャの町は `algorithms/greek-town/index`、神殿1棟だけは `algorithms/landmark/index`

| 値の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `zeus` | ゼウスの館 | ゼウス神殿、ゼウスの宮殿、主神の神殿、ジュピター神殿、ユピテル、Temple of Zeus | 天窓の開いた黄土色の大屋根を長い列柱が囲む、最も大きな宮殿 |
| `hera` | ヘラの館 | ヘラ神殿、ヘーラー、神々の女王、ユノ、ジュノー、Temple of Hera | 紫の帯の神殿の前に、丸い噴水と孔雀の羽の飾りが左右にある |
| `poseidon` | ポセイドンの館 | ポセイドン神殿、ポセイドーン、海の神、ネプチューン、Temple of Poseidon | 青緑の帯の神殿の前に、水をたたえた水盤と岩がある |
| `artemis` | アルテミスの館 | アルテミス神殿、月の女神、狩りの女神、ダイアナ、ディアナ、Temple of Artemis | 緑の帯の神殿の前に、2頭の鹿の像と小さな丸い水盤がある |
| `apollo` | アポロンの館 | アポロン神殿、アポロ、太陽の神、音楽の神、竪琴、Temple of Apollo | 金色の帯の神殿で、前に大きな金の竪琴と三脚の鼎がある |
| `demeter` | デメテルの館 | デメテル神殿、デーメーテール、豊穣の女神、ケレス、セレス、Temple of Demeter | 緑と黄土の帯の神殿を、段々の麦畑と麦束、甕が囲む |
| `aphrodite` | アフロディテの館 | アフロディーテ神殿、愛と美の女神、ヴィーナス、ビーナス、Temple of Aphrodite | 薔薇色の帯の細い神殿の前に、大きな貝を載せた丸い池がある |
| `dionysus` | ディオニュソスの館 | ディオニュソス神殿、酒の神、演劇の神、バッカス、ぶどう棚、Temple of Dionysus | ぶどう棚と、仮面と幕の舞台を左右に持つ、えんじ色の帯の神殿 |
| `ares` | アレスの館 | アレス神殿、アレース、戦いの神、軍神、マルス、Temple of Ares | 赤い帯の砂色の神殿の前に、丸い盾を並べた厚い壁が2枚立つ |
| `athena` | アテナの館 | アテナ神殿、アテーナー、知恵の女神、ミネルヴァ、ふくろう、Temple of Athena | 紺の帯の神殿の脇に機織り機の柱廊があり、ふくろうの像が立つ |
| `hephaestus` | ヘパイストスの館 | ヘパイストス神殿、鍛冶の神、鍛冶場、ウルカヌス、ヴァルカン、Temple of Hephaestus | 暗い金属色の大きな鍛冶場で、屋根に穴、脇に三脚と炭の山がある |
| `hermes` | ヘルメスの館 | ヘルメス神殿、ヘルメース、伝令の神、旅の神、マーキュリー、メルクリウス、Temple of Hermes | 赤茶の帯の神殿の前に、頭の載った石柱と道しるべが立つ |

`works/<作品名>/` に置くファイル。ゼウスの宮殿を、正面を手前にして置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/olympus": ["olympus"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "name": "zeus" } },
				{ "let": { "city": { "$": ["olympus"] } } },
				{ "note": "都の中の1館だけを取り出し、正面を +z へ向けて原点に置く" },
				{ "let": { "ground": "=city.plan.grounds.get(name)", "shape": "=city.pieces.find((p) => p.name === name).made(2)" } },
				{ "let": { "house": "=new T.Mesh(builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]), landmarkMaterial())", "whole": "=new T.Group()" } },
				["house.position.set", "=-ground.x", "=-ground.y", "=-ground.z"],
				["whole.add", "=house"],
				{ "set": { "whole.rotation.y": "=-ground.turn" } },
				{ "let": { "lifted": "=new T.Group()" } },
				["lifted.add", "=whole"],
				{ "set": { "lifted.position.y": "=-new T.Box3().setFromObject(lifted).min.y" } },
				["scene.add", "=lifted"]
			]
		}
	]
}
```

- `"name": "zeus"` を `"name": "athena"` や `"name": "poseidon"` にすると、その神の館と前庭になる。

<!-- 確かめた版 6aa58b -->
