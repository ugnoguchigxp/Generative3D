# キュリオシティの打ち上げ・火星着陸と地上の車輪試験場

NASAのアトラスVロケットが発射台を離れ、円い太陽電池を載せた巡航機が火星へ向かう。赤白のパラシュートが開き、スカイクレーンが三本のロープで探査車を降ろす。地球の研究所には車輪の試験台と、傷んだ車輪を並べた保管棚がある。機体と施設の細部は簡略化した再現模型。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: アトラスV 541、アトラス5、Atlas V 541、打上げ、打ち上げロケット、ロケット発射、発射塔、ケープカナベラル、rocket launch、launch pad、MSL、巡航段、宇宙船、cruise stage、大気圏突入、突入カプセル、熱シールド、遮熱板、耐熱シールド、heat shield、背面シェル、backshell、超音速パラシュート、落下傘、parachute、降下機、降下段、逆噴射、スカイ・クレーン、sky crane、descent stage、軟着陸、着地、Curiosity Mars landing、EDL、車輪試験機、走行試験、耐久試験、車輪の棚、倉庫、金属のとげ、回転台、wheel test rig、JPL
- 向く: 火星の着陸地点で六輪が接地し、降下段が飛び去る。技術者が実験室で一輪を滑らかな道で転がし、次に三輪で固定した石を越える。
- 向かない: 着陸後の走行だけを撮るなら `film/rover/index`。
- 置き方: 飛行は上が +y。巡航機は白い殻と下の遮熱板の境が原点。試験場は床が高さ0で、三輪の走路は x が5 m、進行方向は +z。
- 時間: [飛行の設定](../../../works/six-wheels/flight.json)で打ち上げから離脱までを24秒に短縮。軌道投入、巡航段を切り離す瞬間、車輪を展開する動きは省略。
- 注意: [場面の組み立て](../../../works/six-wheels/places.json)と[機体を動かす手順](../../../works/six-wheels/cuts-a.json)は別。使用例でも準備時に試験場や地表を含む全場面を読み込む。

| 場面 | 選ぶ模型と見どころ |
| --- | --- |
| `at.cape` | 白い先端と銅色の胴、補助ロケット四本のアトラスV。発射台を煙が覆う。 |
| `at.space` | `craft` は直径約4.5 mの殻と遮熱板、上に青い環状の太陽電池を持つ巡航段。 |
| `at.chute` | 開いた傘の直径は約16 m。傘からつり下がる殻の下へ遮熱板が落ちる。 |
| `at.landing` | 逆噴射は八基から四基へ。ロープを約7.5 m繰り出し、探査車を車輪から降ろす。 |
| `at.hall` | 一輪の回転台、三輪の走行試験台、[金属のとげを越す台と保管棚](../../../works/six-wheels/cuts-b.json)。 |
| `at.table`・`at.street`・`at.desk` | 六輪を並べる黒い台、かばんを転がす歩道の段差、研究者の机。机だけは1単位が10 cm。 |

`works/<作品名>/` に置くファイル。場面一式から巡航機を取り出し、太陽電池を上にして回す。

```json
{
	"format": "film",
	"needs": { "../../works/six-wheels/places": ["placesOf"], "three": ["WebGLRenderer"] },
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "見本は巡航機だけを取り出す。全場面を撮る本編では、使用中のレンズを placesOf に渡す。" },
				{ "let": { "renderer": "=new WebGLRenderer()" } },
				{ "let": { "at": { "$await": "=placesOf({ renderer })" } } },
				{ "let": { "craft": "=at.space.craft" } },
				{ "set": { "craft.position.y": 0.83, "craft.visible": true } },
				["scene.add", "=craft"],
				["at.dispose"],
				["renderer.dispose"],
				{ "give": { "$fn": ["t"], "do": [{ "set": { "craft.rotation.y": "=0.6 * t" } }] } }
			]
		}
	]
}
```

<!-- 確かめた版 5a8c85 -->
