# 町や村の家1軒（石造り、木組み、丸太小屋、町家、れんが、店、オフィスビル、西部劇の家など11種）

家を1軒、外側だけ組む。値 `style` で、国と時代の違う11種の壁、窓、戸口、屋根から選び、間口、奥行き、階数を決める。
3階までの家は高さ約4〜12 m で、戸口は大人が通る大きさ。石や板、瓦の目地まで描く、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 家、住宅、建物、民家、一軒家、家並み、町並み、街の建物、house、building、home
- 向く: 旅先や昔の町の話で、家の外観を見せる画。家を何軒も並べて通りや村を作る画。世界の家の造りを見比べる解説
- 向かない: 家の中の場面は `stages/room`、昔の農家の中は `stages/old-house`。西部の町の通りで話す台本は `stages/frontier-street`
- 置き方: 原点は正面の下のまん中で、正面が +z、地面が y = 0。家は −z へ奥行きの分だけ伸びる
- 中と周り: 中の部屋も、地面や道も無い。裏の壁に窓と戸は無い。並べて隠れる横の壁は `left`、`right` で省ける
- 値: `wide` は間口、`deep` は奥行き（m）、`floors` は階数。種を替えると、色、よろい戸、屋根の形、1階が店かが変わる
- 看板: 店の看板の印は読める字ではない。西部の家は看板の字が無く、窓の奥の部屋とガラスが本体と別に返る
- 撮り方: 正面の斜め前から引くと、戸口と屋根の形が両方入る
- 近い物: 芝の屋根の北欧の長い家は `algorithms/norse-house/index`、城や教会は `algorithms/landmark/index`

| `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `stone` | 石造りの家 | 石の家、旧市街の家、ヨーロッパの石の家、stone house | 切石の壁とアーチの戸口、瓦屋根の家 |
| `timber` | 木組みの家 | ハーフティンバー、ドイツの家、中世の家、half-timbered house | 白い壁に木の骨組みが見える、急な屋根の家 |
| `log` | 丸太小屋 | ログハウス、山小屋、ロッジ、log cabin | 茶色い丸太の横縞の壁に、板の急な屋根が載る家 |
| `adobe` | 日干しれんがの家 | アドベ、土の家、砂漠の家、adobe house | 平らな屋根で、壁から梁の先が出た土の家 |
| `machiya` | 町家 | 京町家、日本家屋、和風の家、長屋、machiya | 下は木の格子、上は漆喰の壁で、瓦屋根の家 |
| `brick` | れんがの家 | 煉瓦の家、レンガの家、タウンハウス、brick townhouse | 戸口に石段のある、背の高いれんがの家 |
| `gabled` | オランダの家 | アムステルダムの家、切妻の家、運河の家、Dutch gabled house | 急な破風を通りに向けた、細いれんがの家 |
| `siding` | 板張りの家 | 下見板の家、郊外の家、アメリカの家、漁師町の家、siding house | ペンキを塗った板壁の、切妻屋根の家 |
| `shops` | 店の建物 | 商店、店舗、雑居ビル、shop building | 1階が看板のある店の、2〜3階の建物 |
| `offices` | オフィスビル | ビル、高層ビル、ガラスのビル、office building | 窓が格子に並ぶ、四角いコンクリートのビル |
| `frontier` | 西部の町の家 | 西部劇の家、ウェスタン、開拓時代の家、western false front | 高い看板壁を正面に立てた木の家 |

`works/<作品名>/` に置くファイル。正面の下のまん中を原点にして、木組みの家を建てる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/house": ["house"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["house", { "style": "timber", "wide": 7, "deep": 8, "floors": 2 }, 5] } } },
				{ "let": { "paint": { "$": ["landmarkMaterial"] } } },
				{ "note": "inside（窓の奥の部屋）と clear（透けるガラス）は、西部の家だけが返す" },
				{ "for": "part", "of": "=[it.shape, it.inside].filter((s) => s && s.index.length)", "do": [["scene.add", "=new T.Mesh(builtGeometry([{ shape: part, x: 0, y: 0, z: 0, turn: 0 }]), paint)"]] },
				{ "if": "it.clear && it.clear.index.length", "do": [
					{ "let": { "glass": "=new T.MeshStandardMaterial({ color: '#a9c6cf', transparent: true, opacity: 0.34, roughness: 0.12, side: T.DoubleSide, depthWrite: false })" } },
					["scene.add", "=new T.Mesh(builtGeometry([{ shape: it.clear, x: 0, y: 0, z: 0, turn: 0 }]), glass)"]
				] }
			]
		}
	]
}
```

- `"style": "timber"` を `"style": "machiya"` や `"style": "log"` にすると、町家や丸太小屋になる。
- `"style": "timber", "wide": 7, "deep": 8, "floors": 2` を `"style": "offices", "wide": 16, "deep": 14, "floors": 10` にすると高いビルになる。

<!-- 確かめた版 07935b -->
