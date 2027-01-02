# 中南米の古い町（マヤ・アステカ・インカの集落と町）

コロンブス以前の住まいと仕事場を参考にした、架空の約60 m四方の地区。値 `site` で、トウモロコシ畑のあるマヤの集落、運河と畑のアステカの町、石積みの路地のインカの町に替わる。草葺き屋根、壺や織物まで描く写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 中南米の町、古代アメリカの村、先コロンブス期の町、ラテンアメリカの古代文明、草葺き屋根の家、トウモロコシ畑の村、pre-Columbian town
- 向く: 村人の暮らしを語る舞台として、白い道、運河、石の路地を目の高さで見せる画。石皿や織物、壺を寄りで見せる画。三つの地割を見比べる画
- 向かない: ピラミッドや大神殿の建つ都は作れない（台本の舞台にも無い）。台本の村は `stages/mud-village`
- 置き方: 地区の北の辺の中央が原点で、東が +x、南が +z。単位は m。メキシコ盆地は水面が y = 0 で、岸の地面は0.8 m高い
- 町全体: `createAmericasTown` の `group` を足す。遠い山並みは、その中の `ridges`
- 人の立つ所: `plan.route` が歩く道で、`americasFloor` が足元の高さを返す
- 撮り方: 道や庭の目の高さから撮る。俯瞰すると、町ごとの地割の違いが分かる

| `site` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `ceren` | ホヤ・デ・セレンのマヤの集落 | ホヤ・デ・セレン、マヤの村、マヤ文明の集落、エルサルバドルの村、トウモロコシの村、Joya de Cerén | まっすぐな白い土の道の両側に、草葺き屋根の小屋と土の庭、トウモロコシ畑がある森の中の村 |
| `mexica` | メキシコ盆地のアステカの町 | メキシコ盆地、メキシコの古い町、アステカの町、メシカ、運河の町、チナンパ、浮き畑、丸木舟、Mexica、Aztec | 運河の岸に白壁の家と中庭、木の橋と丸木舟、水路で細長く区切った畑が並ぶ水辺の町 |
| `ollantaytambo` | オリャンタイタンボのインカの町 | オリャンタイタンボ、インカの町、インカの石の町、ペルーの村、アンデスの町、段々畑、石積み、Inca | 大きな石を積んだ壁の路地と水路、台形の戸口、草葺きの切妻屋根が庭を囲み、奥に石段と段々畑 |

`works/<作品名>/` に置くファイル。庭を囲む一世帯の家を置く。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/americas-town": ["americasTown"],
		"../../src/algorithms/americas-town/build": ["americasHouse"],
		"../../src/parts/americas-town/three": ["createAmericasHouse"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plan": { "$": ["americasTown", { "site": "ceren" }, 41] }, "yard": "=plan.courts[1]" } },
				{ "note": "家は正面を原点にして返るので、元の向きと場所へ戻し、庭の地面の高さを床にする" },
				{
					"for": "i",
					"of": "=[...yard.wings.keys()]",
					"do": [
						{ "let": { "front": "=americasHouse(plan, yard.id, i).front", "home": { "$": ["createAmericasHouse", "=plan", "=yard.id", "=i"] } } },
						{ "set": { "home.group.rotation.y": "=front.turn" } },
						["home.group.position.set", "=front.x", "=front.y - yard.y", "=front.z"],
						["scene.add", "=home.group"]
					]
				}
			]
		}
	]
}
```

- `"site": "mexica"` で、白壁の家が囲む運河の町の一世帯になる。
- `"site": "ollantaytambo"` で、石積みの壁と草葺きの切妻屋根の一世帯になる。

<!-- 確かめた版 1fea4c -->
