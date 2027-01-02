# 太陽、惑星、月、木星の衛星を球で作り、大きさや並びを自分で決める天体

14の天体から選んで、赤道の半径を決めた球を作る。土星には環が付き、表面はしま模様やまだらを色で塗る。
模様は撮影用に作った絵柄。大きさは自由で、実物の比で並べると木星や土星が海王星の2倍を超える。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 惑星を並べる、惑星の大きさ比べ、天体の球を作る、自転する惑星、公転する惑星、土星の環、太陽系の天体、celestial bodies、planets
- 向く: 惑星の大きさの比を並べて見せる解説。惑星が自転する画や、太陽のまわりを回る画を自分で組む
- 向かない: 台本で8惑星を順に並べるのは `props/solar-system`、1つの球を置くのは `props/celestial-globe`
- 向かない: 雲や大気、昼夜の境を写実的に見せる像は `film/solar/model`、海と陸のある地球は `film/solar/earth`
- 置き方: 原点は天体の中心で、北は +y、経度0は +z。床に置くには半径より高く上げる
- 値: `radius` は赤道の半径、`polar`（0.5〜1）はつぶれ、`detail`（0〜2）は網の細かさ、ring は環の有無、番号は模様
- 実物の値: `bodies` に半径（km）、距離（月と衛星は回る相手から）、公転の日数、自転の時間、軸の傾きがある
- 描き方: 本体 `ground` と環 ring が返る。色は頂点の色なので、材料は `vertexColors` にし、環は透けて両面を描く
- 動き: 動く部分は無い。自転は球を回し、公転は置く場所を動かす
- 注意: 地球は海が塗られず、全面が陸の色になる。太陽は光を出さないので、照明を受けない材料にする

| `bodies` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `sun` | 太陽 | お日さま、恒星、the Sun | 黄色と橙のまだらの球 |
| `mercury` | 水星 | 第一惑星、内惑星、Mercury | 灰色のまだらの岩の球 |
| `venus` | 金星 | 明けの明星、宵の明星、第二惑星、Venus | 薄い黄土色に、かすかなしまのある球 |
| `earth` | 地球 | 第三惑星、青い惑星、Earth | 緑と砂色のしまと白い極の球 |
| `moon` | 月 | お月さま、地球の衛星、the Moon | 明るい灰色に暗い斑のある球 |
| `mars` | 火星 | 赤い惑星、第四惑星、Mars | 赤茶色のまだらに白い極のある球 |
| `jupiter` | 木星 | 最大の惑星、第五惑星、大赤斑、Jupiter | 茶と白の太いしまと赤い楕円の斑がある球 |
| `io` | イオ | 木星の衛星、ガリレオ衛星、火山の衛星、Io | 黄色に茶色の点が散る球 |
| `europa` | エウロパ | 木星の衛星、ガリレオ衛星、氷の衛星、Europa | 白っぽい肌色に細い筋と点のある球 |
| `ganymede` | ガニメデ | 木星の衛星、ガリレオ衛星、最大の衛星、Ganymede | 茶色がかった灰色のまだらの球 |
| `callisto` | カリスト | 木星の衛星、ガリレオ衛星、Callisto | 暗い灰茶色のまだらの球 |
| `saturn` | 土星 | 環のある惑星、輪っかの星、第六惑星、Saturn | 薄い茶色のしまの球に、すき間のある平たい環 |
| `uranus` | 天王星 | 第七惑星、横倒しの惑星、Uranus | 淡い青緑にかすかなしまの球 |
| `neptune` | 海王星 | 第八惑星、青い巨大惑星、Neptune | 青い球に薄いしま |

`works/<作品名>/` に置くファイル。木星、土星、天王星、海王星を実物の大きさの比で並べ、軸を傾けて自転させる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/solar": ["body"],
		"../../src/algorithms/solar/bodies": ["bodies"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "spinning": [], "names": ["jupiter", "saturn", "uranus", "neptune"], "places": [-5.2, 0, 4.4, 6.2] } },
				{ "for": "[i, name]", "of": "=names.entries()", "do": [
					{ "let": { "radius": "=bodies[name].km / 71492 * 1.6" } },
					{ "let": { "planet": { "$": ["body", { "name": "=name", "radius": "=radius" }] }, "tilted": "=new T.Group()", "turning": "=new T.Group()" } },
					{ "for": "part", "of": "=[planet.ground, planet.ring].filter(Boolean)", "do": [
						{ "let": { "geometry": "=new T.BufferGeometry()" } },
						["geometry.setAttribute", "position", "=new T.BufferAttribute(part.position, 3)"],
						["geometry.setAttribute", "normal", "=new T.BufferAttribute(part.normal, 3)"],
						["geometry.setAttribute", "color", "=new T.BufferAttribute(part.color, 4)"],
						["geometry.setIndex", "=new T.BufferAttribute(part.index, 1)"],
						{ "let": { "ringed": "=part !== planet.ground" } },
						["turning.add", "=new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: ringed, side: ringed ? T.DoubleSide : T.FrontSide }))"]
					] },
					{ "note": "軸の傾きは実物の値。天王星は横倒しになる" },
					{ "set": { "tilted.rotation.x": "=bodies[name].tilt * Math.PI / 180" } },
					["tilted.position.set", "=places[i]", 2.4, 0],
					["tilted.add", "=turning"],
					["scene.add", "=tilted"],
					["spinning.push", "=turning"]
				] },
				{ "give": { "$fn": ["t"], "do": [
					{ "for": "one", "of": "=spinning", "do": [{ "set": { "one.rotation.y": "=t * 0.5" } }] }
				] } }
			]
		}
	]
}
```

- `"=bodies[name].km / 71492 * 1.6"` を `1` にすると、4つが同じ大きさになる。
- `"radius": "=radius" }` を `"radius": "=radius", "ring": "=name === 'saturn' || name === 'uranus'" }` にすると、天王星にも縦に近い環が付く。

<!-- 確かめた版 2bb363 -->
