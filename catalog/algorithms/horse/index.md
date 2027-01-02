# 歩き方と毛色、体つきを選び、道を歩かせて走らせる、骨の入った馬

骨の入った一頭の馬を組み、毎秒の姿勢を付けて道の上を進ませる。脚、首、尾が骨で曲がり、輪郭線と平らな陰影の絵柄。
初めの値は肩の高さ約1.7 mの鹿毛で、大人と並ぶ大きさ。品種、年齢、毛色、馬具で姿が変わる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 馬を歩かせる、馬を走らせる、馬の歩き方、馬の歩様、馬の毛色を選ぶ、馬の体つきを変える、子馬から老馬まで、horse gait、horse animation
- 向く: 馬が道を歩いてくる、曲がる、広場を駆ける画。歩き方や毛色を並べて見比べる解説
- 向かない: 台本で馬を出す場面は `props/horse`。人を乗せて走るのは `film/riding`、全力で駆ける姿勢は `film/horse/run`
- 置き方: 原点は4本の脚の真ん中の地面で、前は +z、馬の左は +x。`drawHorse` で描く物にし、毎秒 `horseAt` の姿勢を付ける
- 道: `going` に歩き方と進んだ長さを渡すと足を合わせる。体の場所と向きは自分で動かし、曲がる道は同じ `way` を使う
- 体の値: `age`（0.1〜30）、`size`（0.8〜1.2）、`heavy` `fat` `leggy` `long` neck `head` `dish` `crest` `croup`（−1〜1）
- 模様の値: `star` は顔の白、`socks`（0〜1）は脚の白、`tone` は濃さ。`mane` `hair` `feather` は毛、`tack` `leather` は馬具
- 馬具: `tack` を `wagura` にすると、前後の高い和鞍、胸懸と左右の鐙を馬体に合わせる。手綱も付く
- 動き: `acts` に、足で打つ、かく、見る、食べる、すり寄る、草を食む、驚く、かむ、首を垂れる、いななく、立ち上がるなどを秒で並べる
- 部品と関節: 皮膚、耳、目、毛、革、金具が別の形で返る。`at` に骨の名前と場所を渡すと、その秒の位置が分かる
- 品種: 名前は `props/horse` の表の値 `breed` と同じ

| `gaits` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| walk | 常歩 | 並足、なみあし、歩き、ウォーク、walk | 4本の脚を1本ずつ順に運ぶ、ゆっくりした歩み |
| `trot` | 速足 | 速歩、はやあし、トロット、だく足、trot | 斜め向かいの2本をほぼそろえて運ぶ、弾む足取り |
| `canter` | 駈歩 | 駆け足、かけあし、キャンター、canter | 体を前後に揺らし、3拍で跳ぶように駆ける |

| `coats` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| bay | 鹿毛 | しかげ、茶色の馬、bay horse | 茶色の体に、黒いたてがみと尾と脚先 |
| `dark-bay` | 黒鹿毛 | くろかげ、こげ茶の馬、dark bay horse | こげ茶の体に黒いたてがみと脚先 |
| `black` | 青毛 | あおげ、黒い馬、黒馬、black horse | 全身が黒 |
| `chestnut` | 栗毛 | くりげ、栗色の馬、赤茶の馬、chestnut horse | 全身が赤みのある茶色 |
| `liver` | 栃栗毛 | とちくりげ、濃い栗毛、liver chestnut horse | 全身が赤黒い濃い茶色 |
| `palomino` | 月毛 | つきげ、金色の馬、パロミノ、palomino horse | 金色がかった体に、白いたてがみと尾 |
| `buckskin` | 河原毛 | かわらげ、黄土色の馬、バックスキン、buckskin horse | 黄土色の体に黒いたてがみと脚先 |
| `dun` | 薄墨毛 | うすずみげ、灰茶色の馬、ダン、dun horse | くすんだ灰茶色の体に黒いたてがみと脚先 |
| `grey` | 芦毛 | 葦毛、あしげ、灰色の馬、grey horse | 明るい灰色の体に白いたてがみ、脚先は黒っぽい |
| `dapple` | 連銭芦毛 | れんぜんあしげ、連銭葦毛、斑点のある灰色の馬、dapple grey horse | 灰色の体に丸い白い斑が散る |
| `white` | 白毛 | しろげ、白い馬、白馬、white horse | 全身が白く、蹄も淡い色 |
| `roan` | 粕毛 | かすげ、霜降りの馬、ローン、roan horse | 白い毛が混じったようなまだらの灰色に、黒い脚先 |
| `pinto` | 駁毛 | ぶち、ブチの馬、まだらの馬、斑毛、pinto horse | 茶と白の大きな模様 |
| `leopard` | 豹紋 | 水玉の馬、豹柄の馬、アパルーサ、leopard appaloosa | 白い体に黒い小さな斑点が散る |

`works/<作品名>/` に置くファイル。月毛が常歩、ぶちが速足、栗毛が駈歩で、3つの輪を回る。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/horse": ["createHorse"],
		"../../src/algorithms/horse/motion": ["horseAt", "paced"],
		"../../src/props/horse/drawn": ["drawHorse"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "herd": [] } },
				{ "for": "it", "of": [{ "coat": "palomino", "gait": "walk", "round": 2.8, "start": 0 }, { "coat": "pinto", "gait": "trot", "round": 4.8, "start": 2.1 }, { "coat": "chestnut", "gait": "canter", "round": 7, "start": 4.2 }], "do": [
					{ "let": { "horse": { "$": ["createHorse", { "coat": "=it.coat" }, 7] } } },
					{ "let": { "drawn": "=drawHorse(horse)" } },
					["scene.add", "=drawn.object"],
					{ "note": "way は進んだ長さから、地面の場所と向きを返す。ここでは半径 round の輪" },
					{ "let": { "way": "=(gone) => ({ x: it.round * Math.sin(it.start + gone / it.round), z: it.round * Math.cos(it.start + gone / it.round), yaw: it.start + gone / it.round + Math.PI / 2 })", "journey": "=paced(it.gait, 80, horse.measures.high)" } },
					["herd.push", { "horse": "=horse", "drawn": "=drawn", "way": "=way", "journey": "=journey", "gait": "=it.gait" }]
				] },
				{ "give": { "$fn": ["t"], "do": [
					{ "for": "one", "of": "=herd", "do": [
						{ "let": { "gone": "=one.journey.gone(t + 2)" } },
						{ "note": "horseAt は体の姿勢だけを返すので、場所と向きは way の値に合わせる" },
						{ "let": { "here": "=one.way(gone)" } },
						["one.drawn.object.position.set", "=here.x", 0, "=here.z"],
						{ "set": { "one.drawn.object.rotation.y": "=here.yaw" } },
						["one.drawn.pose", { "$": ["horseAt", "=one.horse", { "second": "=t", "seed": 7, "acts": [], "going": { "gait": "=one.gait", "gone": "=gone", "total": 80, "way": "=one.way" } }] }],
						["one.drawn.object.updateMatrixWorld", true]
					] }
				] } }
			]
		}
	]
}
```

- `"coat": "pinto", "gait": "trot"` を `"coat": "black", "gait": "canter"` にすると、まん中の輪が黒い馬の駆け足になる。
- `"coat": "=it.coat" }` を `"coat": "=it.coat", "age": 0.3 }` にすると、3頭とも脚の長い子馬になる。

<!-- 確かめた版 bc6b62 -->
