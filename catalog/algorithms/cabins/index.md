# 乗り物の客室と車内（旅客機の客室、電車の客車、貨車の中）

旅客機、電車、貨車の中だけを、値で1両分組む。飛行機は席の列と荷物入れ、電車は長椅子、吊り革、中吊り、貨車は木箱や樽などの積荷が並ぶ。外側の機体や車体は無く、模様の無い平らな色の、模型のような絵。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 客室、車内、機内、客車、車両の中、電車の中、列車の車内、乗り物の中、座席の並び、cabin、train interior、airplane interior
- 向く: 作品で電車や旅客機の客室を見せる画。座席の並びや等級の違いを並べて比べる画。貨車の荷の積み方を見せる画
- 向かない: 台本で人が飛行機の操縦室に座る場面は `stages/cockpit`
- 向かない: 飛ぶ旅客機を外から見せる画は `stages/flight`、船の操舵室は `stages/ship-bridge`
- 向かない: 台本の人の芝居は、この客室の中ではできない。室内で話す場面は `stages/room`
- 置き方: 原点は室内のまん中の床で、x が幅、z が前後。床より下へ出る面があるので、例は0.41 m 持ち上げる
- 値: `planCabin` に乗り物と様式などの値、種を渡し、`buildCabin` で形にする。座る所は `seats`、床に立つ物は `footings`
- 飛行機の値: `wide`（3.5 m で通路1本、5.5 m で2本）、列の数 `rows`、列の間隔 `pitch`、横の並び `layout`、荷物入れ `bins`
- 電車の値: 席 `seats`、吊り革 `straps`、つかまる棒 `poles`、荷棚 `racks`、扉の数 `doors`、長さ `long`
- 貨車の値: 積荷 `load` と量 `fill`、棚、荷を縛るレール `rails`、扉 `doors`
- 撮り方: 斜め上から見ると、手前の壁を透かして席や荷の並びが分かる
- 近い物: 席1脚だけを置くなら `props/rowseat`、`things/podseat`、`props/carbench`、吊り革は `things/strap`

| `vehicle` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `plane` | 旅客機の客室 | 飛行機の中、機内、機内の座席、airplane cabin | 左右の丸い窓と荷物入れの下に、席の列が並ぶ幅約5.6 m の客室 |
| `coach` | 電車の客車 | 電車の車内、列車の中、車両の中、鉄道の客車、train car | 長い窓の車体に席が並ぶ、幅3 m ほどの車両 |
| `wagon` | 貨車 | 貨物列車の中、有蓋車、荷物車の中、freight car | 屋根の弓形の骨と壁の下に、積荷を積んだ細長い車内 |

| `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `economy` | エコノミークラスの客室 | エコノミー席、普通席の機内、economy class | 青い席が横に9つ、何列も詰まって並び、上に荷物入れ |
| `business` | ビジネスクラスの客室 | ビジネス席、寝台になる席、business class | 肩の高さの白い仕切りで囲んだ席が、間を空けて並ぶ |
| `first` | ファーストクラスの客室 | ファースト席、個室の席、first class | 高い壁と引き戸に囲まれた広い個室が6つ |
| `commuter` | 通勤電車 | ロングシートの電車、吊り革の車内、通勤列車、commuter train | 壁沿いの長椅子、吊り革、中吊りの広告、扉の上の画面 |
| `suburban` | 近郊電車 | セミクロスシート、ボックス席のある電車、suburban train | 扉の脇の長椅子と、向かい合う箱の席が混じる |
| `local` | ローカル線の客車 | 旧型客車、レトロな木の車内、ボックスシート、local train | 背の高い赤い箱の席、木の壁、丸い灯り |
| `express` | 特急の車内 | 特急列車、指定席の車内、limited express | 赤い2人掛けの倒れる席が左右に並ぶ |
| `bullet` | 新幹線の車内 | 新幹線、高速鉄道の客室、bullet train | 青い倒れる席が2人掛けと3人掛けで並ぶ、白い壁の車内 |
| `green` | グリーン車 | 一等車、上級の座席の車両、green car | 茶色い革の広い2人掛けの席が並ぶ |
| `boxcar` | 有蓋車 | 板張りの貨車、有蓋貨車の中、boxcar | 茶色の板の壁に鉄の柱と弓の骨、樽と木箱の積荷 |
| `steel` | 鋼の貨車 | 鉄の貨車、コンテナ風の貨車、steel wagon | 灰色の壁と柱の間に、木箱を積んだ貨車 |
| `parcels` | 荷物車 | 郵便車、小包の車両、parcel van | 壁沿いの棚と床に、段ボールと青い箱が並ぶ |

`works/<作品名>/` に置くファイル。エコノミークラスの客室を1区画組み、部位ごとの材料の色で塗る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/rooms/cabins": ["planCabin", "buildCabin"],
		"../../src/parts/rooms/kinds": ["roomAlbedo"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "cabin": { "$": ["buildCabin", { "$": ["planCabin", "plane", { "style": "economy" }, 5] }] } } },
				{ "let": { "whole": "=new T.Group()" } },
				{ "note": "role が wall の面は片面だけ描くと、手前の壁の後ろから中が見える" },
				{ "for": "piece", "of": "=cabin.pieces.filter((p) => p.role !== 'unseen' && !p.near)", "do": [
					{ "let": { "g": "=new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(piece.shape.position, 3)).setAttribute('normal', new T.BufferAttribute(piece.shape.normal, 3)).setIndex(new T.BufferAttribute(piece.shape.index, 1))" } },
					{ "let": { "m": "=new T.MeshStandardMaterial({ color: new T.Color().setRGB(...roomAlbedo(piece.stuff)), roughness: 0.8, side: piece.role === 'wall' ? T.FrontSide : T.DoubleSide, transparent: piece.role === 'clear', opacity: piece.role === 'clear' ? 0.25 : 1 })" } },
					["whole.add", "=new T.Mesh(g, m)"]
				] },
				{ "note": "床より下へ出る面があるので、0.41 m 持ち上げる" },
				{ "set": { "whole.position.y": 0.41 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"plane", { "style": "economy" }` を `"coach", { "style": "bullet" }` にすると、青い席が並ぶ新幹線の車内になる。
- `"plane", { "style": "economy" }` を `"coach", { "style": "commuter" }` にすると、長椅子と吊り革の通勤電車になる。
- `"plane", { "style": "economy" }` を `"wagon", { "style": "boxcar" }` にすると、樽と木箱を積んだ貨車になる。

<!-- 確かめた版 1cb8a9 -->
