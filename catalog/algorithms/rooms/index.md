# 値で部屋を建てる（間取りの形、窓、扉、柱、天井、灯り）

床、壁、天井に、窓、扉、柱、灯りを付けた部屋を1室組む。値 `shape` で長方形、L字、八角形、丸い部屋などを選び、`style` で和室や中華風、中世の城、倉庫、オフィスに姿が変わる。手前の壁は描かず、外から中をのぞける。模様の無い平らな色の、模型のような絵。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 室内、間取り、部屋づくり、値で作る部屋、内装、部屋の模型、部屋を作る、部屋の形、天井の高い部屋、room、interior、floor plan
- 向く: 作品に、窓や扉の数と位置を決めた部屋を置く画。間取りの形や様式を並べて見比べる画。上から見下ろして家具の置き場を説明する画
- 向かない: 台本で人が部屋に立って話し、机に着く場面は `stages/room`（`shape` などの値も同じ名前で選べる）
- 向かない: 列車や旅客機の中は `algorithms/cabins/index`
- 置き方: 原点は床のまん中で、床が y = 0。幅は x、奥行きは z の向きで、手前（+z）の壁は外から見えないように描かない
- 値: `planRoom` に様式や幅などの値と種を渡し、`buildRoom` で形にする。`wide` 3〜12 m、`deep` 3〜10 m、壁の高さ `high` 2.1〜5 m
- 天井: `ceiling` で平ら、片流れ、切妻を選び、`rise` で上がる高さ、`beams` で梁の太さを選ぶ
- 数: 窓 `windows` は 0〜12、扉 `doors` は 0〜3、柱 `pillars` と灯り `lamps` は 0〜8。柱の形は角柱、丸柱、H形鋼などを選ぶ
- 色と質: 部位ごとに材料の名前が返る。壁の模様は別の描き方が要るので、例は材料の色だけで塗る
- 撮り方: 手前からやや上の目で見ると、3面の壁と床が入る。真上からは間取りの形が分かる
- 近い物: 窓だけ、扉だけ、柱だけを置くなら `things/window`、`things/door`、`props/pillar`

| `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `western` | 洋室 | 洋間、洋風の部屋、西洋の部屋、western room | 白い扉と上げ下げ窓、天井の縁の飾り、シャンデリアのある部屋 |
| `japanese` | 和室 | 日本間、座敷、畳の部屋、Japanese room | 木の柱と竿縁、障子、引き戸、紙の丸い灯りの部屋 |
| `chinese` | 中華風の部屋 | 中国の部屋、中国風の間、Chinese room | 朱塗りの丸柱、丸い戸口、格子の窓、灯籠の部屋 |
| `middle-eastern` | 中東風の部屋 | アラビア風の部屋、イスラム風、Middle Eastern room | 馬蹄形の扉と透かし窓、真鍮の灯りのある部屋 |
| `medieval` | 中世の城の部屋 | 城の部屋、石の部屋、中世の広間、medieval room | 灰色の壁に太い梁の切妻天井、アーチの扉、ろうそくの輪 |
| `loft` | 煉瓦のロフト | ロフト、倉庫を改装した部屋、loft | れんが色の壁に黒い梁、黒い枠の大きな格子窓 |
| `garage` | ガレージ | 車庫、作業場、garage | 上に開く板の大戸と蛍光灯のある、灰色の車庫 |
| `warehouse` | 倉庫 | 物流倉庫、工場の建屋、warehouse | 鉄骨の梁と高い所の窓を持つ、大きく高い灰色の建屋 |
| `period-office` | 近代の事務室 | 昔の事務所、20世紀初めの事務室、レトロな事務室、period office | 緑の壁、えんじのカーテン、帳簿の棚の事務室 |
| `office` | 現代のオフィス | 事務所、会社の部屋、オフィス、office | 青灰の壁、ブラインド、ファイル棚、蛍光灯の部屋 |

| `shape` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `box` | 長方形の部屋 | 四角い部屋、角部屋、box room | 四隅が直角の長方形の部屋 |
| `L` | L字の部屋 | L字型、かぎ形の間取り、L-shaped room | 奥の片隅が欠けた、かぎ形の部屋 |
| `T` | T字の部屋 | T字型、丁字の間取り、T-shaped room | 手前に向かって幅が広がる、T の形の部屋 |
| bay | 張り出しのある部屋 | 出窓のある部屋、ベイウィンドウ、bay window room | 奥の壁の中ほどが外へ張り出した部屋 |
| `hexagon` | 六角形の部屋 | 六角の間、六角の部屋、hexagonal room | 6面の壁で囲む部屋 |
| `octagon` | 八角形の部屋 | 八角の間、八角の部屋、octagonal room | 8面の壁で囲む部屋 |
| `round` | 丸い部屋 | 円形の部屋、円い部屋、塔の部屋、round room | 細かい多角形で円に近づけた部屋 |

| `window` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `sash` | 上げ下げ窓 | 上下に開く窓、ダブルハング窓、洋風の窓、sash window | 上下2枚のガラスに、中の横桟と縦の桟 |
| `casement` | 外開きの窓 | 開き窓、観音開きの窓、casement window | 左右2枚の戸が合わさる窓 |
| `sliding` | 引き違い窓 | 引き違いのサッシ、横に引く窓、sliding window | 大きな2枚のガラスを縦の框で分けた窓 |
| `grid` | 格子の多い窓 | 桟の多いガラス窓、格子窓、grid window | 細い桟で小さな四角に区切った窓 |
| `fixed` | はめ殺しの窓 | 一枚ガラスの窓、開かない窓、fixed window | 枠と一枚のガラスだけの窓 |
| `shoji` | 障子 | 紙の窓、和室の窓、shoji | 細かい木の格子に紙を張った窓 |
| `lattice` | 中華の格子窓 | 花窓、中国の窓、lattice window | 四角が入れ子になった格子の窓 |
| `screen` | 透かし彫りの窓 | 透かし板の窓、アラベスクの窓、pierced screen | 斜めに細かく組んだ透かし板の窓 |

| `door` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `panelled` | 鏡板の扉 | 鏡板のドア、框戸、panelled door | 浮き出た鏡板が6枚の片開き |
| `flush` | 平らな扉 | フラッシュ戸、一枚板のドア、flush door | 模様の無い平らな片開き |
| `plank` | 板張りの扉 | 板戸、鉄帯の扉、plank door | 縦の板に黒い鉄の帯が2本の片開き |
| `double` | 両開きの扉 | 両開きドア、観音扉、double door | 鏡板の付いた扉が左右に並ぶ両開き |
| `slide` | 引き戸 | ふすま、襖、sliding door | 黒い縁の2枚の引き戸 |
| `glazed` | ガラス戸 | 格子ガラスの扉、フレンチドア、glazed door | 桟で区切ったガラスがはまる片開き |
| `lattice` | 格子戸 | 中華の格子の扉、格子の扉、lattice door | 上に縦の格子がある両開き |
| `none` | 扉の無い戸口 | 開口部、戸の無い入り口、戸を付けない戸口、doorway | 戸を付けず、壁の穴だけの戸口 |

`works/<作品名>/` に置くファイル。和室を1室建て、部位ごとの材料の色で塗る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/rooms": ["planRoom", "buildRoom"],
		"../../src/parts/rooms/kinds": ["roomAlbedo"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "room": { "$": ["buildRoom", { "$": ["planRoom", { "style": "japanese", "shape": "box", "wide": 5.46 }, 5] }] } } },
				{ "let": { "whole": "=new T.Group()" } },
				{ "note": "role が wall の面は片面だけ描くと、手前の壁の後ろから中が見える" },
				{ "for": "piece", "of": "=room.pieces.filter((p) => p.role !== 'unseen' && !p.near)", "do": [
					{ "let": { "g": "=new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(piece.shape.position, 3)).setAttribute('normal', new T.BufferAttribute(piece.shape.normal, 3)).setIndex(new T.BufferAttribute(piece.shape.index, 1))" } },
					{ "let": { "m": "=new T.MeshStandardMaterial({ color: new T.Color().setRGB(...roomAlbedo(piece.stuff)), roughness: 0.8, side: piece.role === 'wall' ? T.FrontSide : T.DoubleSide, transparent: piece.role === 'clear', opacity: piece.role === 'clear' ? 0.25 : 1 })" } },
					["whole.add", "=new T.Mesh(g, m)"]
				] },
				{ "note": "床の面が地面と重ならないように、少し持ち上げる" },
				{ "set": { "whole.position.y": 0.01 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"style": "japanese"` を `"style": "medieval"` にすると、石の壁と切妻の天井の部屋になる。
- `"style": "japanese"` を `"style": "chinese"` にすると、赤い柱と丸い戸口の部屋になる。
- `"shape": "box"` を `"shape": "octagon"` にすると、八角形の部屋になる。

<!-- 確かめた版 845ab9 -->
