# 西部劇の町の店（酒場、宿屋、雑貨屋、銀行、保安官事務所、床屋、鍛冶屋、貸し馬屋など10種）

アメリカ西部の開拓町の店を、通りに面した建物の外側だけ1軒ずつ組む。通りに看板壁や切妻の正面を向けた建物で、英語の看板、張り出した屋根や2階の露台、店ごとの窓の文字と飾りが付く。
平屋か2階建てで、戸口は大人が通る大きさ。塗りのはげた板や屋根板まで描く、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 西部劇の店、ウェスタンの店、開拓時代の店、西部の商店、看板建築の店、western shop、frontier shop
- 向く: 西部劇で町の店を1軒ずつ見せる画。主人公が酒場や保安官事務所の前に着く場面の背景。開拓町の商いを順に紹介する解説
- 向かない: 人が通りに立って話し、向き合う台本は `stages/frontier-street`。どの店かを選ばない家1軒の外側は `algorithms/house/index` の `frontier`
- 置き方: 原点は建物の正面の下のまん中で、正面が +z、地面が y = 0。建物は −z へ奥行きの分だけ伸びる
- 中と周り: 窓の奥は浅い部屋の見せかけで、中には入れない。地面、通り、人、馬は無い。板の歩道は `boardwalk` で別に敷く
- 値: `house` の `front.trade` で店を選ぶ。`front.words` で看板の字、`floors` で階数、`front.walk` で建物の前の板張りの奥行き（m、省くと歩道の屋根が無い）
- 看板: `signs` で返る看板の文字は、`signOn` で建物の形に足してから描く。足さないと看板が出ない

| `front.trade` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `saloon` | 酒場 | サルーン、バー、西部の飲み屋、saloon | 2階に露台があり、腰の高さの揺れ扉の上に骨を飾る酒場 |
| `hotel` | 宿屋 | ホテル、旅館、宿、hotel | 2階の露台に赤白青の幕を垂らし、ガラス戸を持つ宿 |
| `store` | 雑貨屋 | よろず屋、商店、食料品店、general store | 張り出し屋根の下に物を吊るし、窓の奥に棚がある雑貨の店 |
| `bank` | 銀行 | 西部の銀行、れんがの銀行、bank | れんがの正面で、歩道に屋根が無い銀行 |
| `sheriff` | 保安官事務所 | シェリフの事務所、保安官の詰め所、牢のある事務所、sheriff's office | 窓に鉄格子、壁に手配書がある平屋の事務所 |
| `barber` | 床屋 | 理髪店、散髪屋、風呂屋、barber shop | 赤白の縞の棒を店先に掲げ、窓の奥に椅子がある平屋の床屋 |
| `office` | 事務所 | 土地事務所、鑑定所、電信局、新聞社、land office | 土地、鑑定、電信、新聞の看板を掲げる事務所 |
| `smithy` | 鍛冶屋 | 鍛冶場、蹄鉄屋、blacksmith | 素の板壁の大きな戸口の上に蹄鉄を掲げ、れんがの煙突がある鍛冶屋 |
| `livery` | 貸し馬屋 | 馬屋、厩舎、馬小屋、livery stable | 大きな戸口の上に牛の頭骨と干し草の口がある2階建ての馬屋 |
| `home` | 住まいの家 | 民家、西部の住宅、開拓者の家、homestead house | 看板が無く、切妻の屋根が通りに見える住まい |

`works/<作品名>/` に置くファイル。酒場、保安官事務所、雑貨屋を並べ、前に板の歩道を敷く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/house": ["house"],
		"../../src/algorithms/house/pieces": ["built", "frame"],
		"../../src/algorithms/frontier": ["boardwalk"],
		"../../src/stages/grounds/signs": ["signOn"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "paint": { "$": ["landmarkMaterial"] } } },
				{ "let": { "glass": "=new T.MeshStandardMaterial({ color: '#a9c6cf', transparent: true, opacity: 0.34, roughness: 0.12, side: T.DoubleSide, depthWrite: false })" } },
				{ "for": "shop", "of": [{ "trade": "saloon", "floors": 2, "x": -8.6 }, { "trade": "sheriff", "floors": 1, "x": 0 }, { "trade": "store", "floors": 1, "x": 8.6 }], "do": [
					{ "let": { "it": { "$": ["house", { "style": "frontier", "wide": 8, "deep": 9, "floors": "=shop.floors", "front": { "trade": "=shop.trade", "walk": 2.6 } }, 5] } } },
					{ "for": "sign", "of": "=it.signs", "do": [["signOn", "=it.shape", "=frame([0, 0, 0])", "=sign", 7]] },
					{ "for": "part", "of": "=[it.shape, it.inside].filter((s) => s && s.index.length)", "do": [["scene.add", "=new T.Mesh(builtGeometry([{ shape: part, x: shop.x, y: 0, z: 0, turn: 0 }]), paint)"]] },
					{ "if": "it.clear && it.clear.index.length", "do": [["scene.add", "=new T.Mesh(builtGeometry([{ shape: it.clear, x: shop.x, y: 0, z: 0, turn: 0 }]), glass)"]] }
				] },
				{ "let": { "walk": { "$": ["built"] } } },
				["boardwalk", "=walk", "=frame([0, 0, 0])", 25.2, 2.6, 3],
				["scene.add", "=new T.Mesh(builtGeometry([{ shape: walk, x: 0, y: 0, z: 0, turn: 0 }]), paint)"]
			]
		}
	]
}
```

- `"trade": "sheriff", "floors": 1` を `"trade": "smithy", "floors": 1` にすると、まん中が鍛冶屋になる。
- `"trade": "store", "floors": 1` を `"trade": "hotel", "floors": 2` にすると、右が2階建ての宿屋になる。

<!-- 確かめた版 47ec4f -->
