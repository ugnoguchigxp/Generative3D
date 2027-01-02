# 長さや扉の数を変え、何両もつないで走らせる実物大の電車と機関車

実物の大きさの鉄道車両を1両ずつ組み、何両もつないだ編成にもできる。長さ、扉の数、先頭のとがり方などを数で変えられる。
窓、扉、帯、車輪を面と箱で表した簡素な絵柄。1両の長さは約8 mから27 mある。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 実物大の電車、列車の編成、何両もつないだ列車、走る列車、車両の長さを変える、扉の数を変える、動輪の数を変える、鉄道車両を組む、train formation、railway cars
- 向く: 長い列車が線路を走って通り過ぎる画。車両の長さや扉の数の違いを並べて見せる解説
- 向かない: 台本で車両の模型1両を見せる場面は `props/train-model`、ホームに着いて扉を開ける電車は `props/commuter-train`
- 置き方: 原点は1両なら車両の、編成なら全体の長さの真ん中。前は +z、y = 0 はレールの上面。レールと架線は無いので別に置く
- 組み方: `createSceneTrains` に種類を渡し、`build` で1両、`formation` で両数を決めた編成。走らせるときは全体を z の向きに動かす
- 値: `long` `wide` `high` `floor`（m）、`nose` `tipWide` `tipHigh` `boxiness` で先頭の形、`doors`（0〜6）、`pantographs`（0〜2）、`trailer` は中間車の長さ
- 蒸気の値: `driver`（動輪の直径）、`drivers`（2〜5）、`boiler`（太さ）。扉、先頭の形、パンタグラフの値は効かない
- 値を変えた車両: `train` が形だけを返す。番号 `part` で面を分け、`trainMaterials` の材料を付ける（色も変えられる）
- 動く部分: 無い。車輪も扉も車体と一体で、回らず開かない。動かせるのは車両ごとの向きと位置
- 種類: 名前は `props/train-model` の表の値 `kind` と同じ

`works/<作品名>/` に置くファイル。3両の通勤電車を走らせ、隣に短くして扉を2つにしたクリーム色の1両を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/train": ["train", "trainKinds", "trainParts"],
		"../../src/parts/trains/three": ["createSceneTrains", "trainMaterials"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "made": { "$": ["createSceneTrains", "zairai"] } } },
				{ "let": { "row": "=made.formation(3, 1)" } },
				{ "note": "y = 0 がレールの上面なので、レールの高さの分だけ持ち上げる" },
				{ "set": { "row.position.y": 0.15 } },
				["scene.add", "=row"],
				{ "let": { "shape": { "$": ["train", { "...": "=trainKinds.zairai", "long": 13, "doors": 2 }] }, "paint": { "$": ["trainMaterials", "zairai"] }, "own": "=new T.Group()" } },
				["paint.body.color.set", "#d8c596"],
				{ "for": "[i, name]", "of": "=trainParts.entries()", "do": [
					{ "let": { "geometry": "=new T.BufferGeometry()" } },
					["geometry.setAttribute", "position", "=new T.BufferAttribute(shape.position, 3)"],
					["geometry.setAttribute", "normal", "=new T.BufferAttribute(shape.normal, 3)"],
					["geometry.setIndex", "=Array.from(shape.index).filter((v) => shape.extra.part.data[v] === i)"],
					["own.add", "=new T.Mesh(geometry, paint[name])"]
				] },
				["own.position.set", 6, 0.15, 12],
				["scene.add", "=own"],
				{ "for": "x", "of": [-0.91, 0.91, 5.09, 6.91], "do": [
					{ "let": { "rail": "=new T.Mesh(new T.BoxGeometry(0.07, 0.15, row.userData.long + 14), new T.MeshStandardMaterial({ color: '#4a4440', metalness: 0.4, roughness: 0.6 }))" } },
					["rail.position.set", "=x", 0.075, 6],
					["scene.add", "=rail"]
				] },
				{ "give": { "$fn": ["t"], "do": [{ "set": { "row.position.z": "=t * 3" } }] } }
			]
		}
	]
}
```

- `"long": 13, "doors": 2` を `"long": 26, "doors": 6` にすると、隣の1両が長くなり、扉が片側6枚になる。
- `made.formation(3, 1)` を `made.formation(6, 1)` にすると、6両の編成になる。

<!-- 確かめた版 cf4ff3 -->
