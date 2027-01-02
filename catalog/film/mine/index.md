# 木枠とトロッコの線路が続く炭鉱の坑道

内側に傾いた柱が低い梁を支え、板の間から岩肌がのぞく。枕木の上を二本のレールが走り、左右の柱に交互にランプが掛かる。ベルギーのベルニサール炭鉱を描いた模型で、木組みや軌間は撮影用の想定。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 鉱山、採掘場、坑内、横坑、地下トンネル、炭坑、切羽、支保工、坑木、鉱山鉄道、坑道の継続生成、coal mine、mine tunnel、mine gallery、minecart track
- 向く: 坑夫がつるはしでイグアノドンの化石を掘り当て、荷車で運び出す場面。ランプを目印にまっすぐ地下を進む主観映像
- 向かない: 曲がり角や分岐の先をのぞく場面。直線の横坑だけを作る。外から撮ると手前の岩盤が透けて木枠がむき出しになる
- 置き方: 既定では掘り進む面（切羽）の足元を基準に、入口側が +z、上が +y。床の内幅は2.70 m、梁下の高さは2.25 m、レールの中心間隔は1.44 m
- 壁際: 粘土は原点から入口側に張り出す。下の例では壁面が z 約0.02〜0.23 m にある
- 撮り方: 線路の中央で目の高さを1.5 m にし、切羽を見るときは −z に向ける。ランプの周りを照らす光源は別に置く
- 作例: [骨](../../../works/bernissart/mine.json)・[つるはし](../../../works/bernissart/pick.json)・[荷車](../../../works/bernissart/haulage.json)は別に置く
- 近い物: 発掘図の背景に粘土の断面だけを広げるなら [粘土の壁](rock.md)

| 値 | 見える範囲 |
| --- | --- |
| `through: false`（既定） | 距離0を基準に粘土の壁を作る。距離は0以上 |
| `through: true` | 前後に延びる。負の距離からも始められる |

切羽の近くの木枠に灯りをともす。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../film/mine": ["gallery"],
		"../../film/mine/section": ["lamp"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "mine": { "$": ["gallery", { "reach": 4 }, 1878] } } },
				{ "note": "最初の区間を作る。撮影が終わったら mine.dispose を呼ぶ" },
				["mine.at", 0],
				{
					"let": {
						"bulb": { "$": ["lamp", "=mine.values", 0] },
						"light": "=new T.PointLight(0xffbe73, 6, 5.4)"
					}
				},
				["light.position.set", "=bulb.x * 0.89", "=bulb.y - 0.06", "=bulb.s"],
				["scene.add", "=mine.g", "=light"]
			]
		}
	]
}
```

- 継続生成するには[坑道を進む例](../../../examples/film/mine/main.json)のように `{ through: true, reach: 16 }` にし、毎コマ距離 `s` を渡す。`mine.at(s)` が返す原点をカメラ・人物・灯りの絶対 z 座標から引く。霧で奥を隠す距離は `reach` より短くする

<!-- 確かめた版 7fdd7d -->
