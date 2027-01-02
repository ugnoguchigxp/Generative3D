# 番地で続く江戸の街路（歩き続けられる町、地区ごとに変わる店と目印）

土の通りの両側に瓦屋根の町家と店が切れ目なく続き、地区が替わると店の顔ぶれと目印が変わる。裏には長屋の屋根の列が並ぶ。
江戸の町人地を思わせる架空の町で、木の色と紺の瓦の写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 歩き続ける江戸の町、江戸町歩き、どこまでも続く城下町、日本の古い町並み、時代劇の長い通り、日本の街路、endless Edo town、Japanese old town walk
- 向く: 通りを先へ先へと歩いて行く画。町を移りながら店と目印を見せる画。長い町並みを空から見せる画
- 向かない: 通り1本で両端が閉じる町は `algorithms/edo/index`。こちらは60 mの地区を西と東へつなぐ。組めるのは江戸の町だけ
- 置き方: 地区は x 方向に並び、原点は地区0の通りの中央、地面が y = 0。`town.update` は指定の地区と西と東の隣を組む
- 番地と種: 番地は BigInt で渡し、東へ行くと増える。同じ種と番地なら同じ町になる
- 目印: 版 edo-walk-2 では地区0に火の見櫓、西隣に稲荷の鳥居、東隣に白壁の土蔵が建つ。先の地区は番地と種で決まる
- 店: 地区0には紙、反物、青物、米、酒、器、和傘、蕎麦の8種の店があり、先の地区では組み合わせが変わる
- 舞台: `src/stages/japan-streets` の `edoSetting` は、店先や表通りに2〜3人の立ち位置を作る。散歩の道は `src/themes/walk` も使う
- 中と周り: 人は置かない。店と家の中には入れない。組んだ3地区の外には町が無い
- 撮り方: 通りの中央から低い目線で x 方向を向くと町が奥まで続き、高い所からは屋根の列が撮れる
- 近い物: 1棟ずつの家は `algorithms/japanese-house/index`、赤い橋の掘割の舞台は `stages/edo-canal`

`works/<作品名>/` に置くファイル。地区0と西と東の隣の、180 mの町を置く。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/places/edo/scene": ["edoModels"],
		"../../src/places/edo/districts": ["edoBlocks"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "反物、紙包み、桶、提灯は GLB。読んでから町に渡す" },
				{ "let": { "urls": {
					"edo-paper": { "$asset": "../../src/parts/edo/assets/edo-paper.glb" },
					"edo-silk": { "$asset": "../../src/parts/edo/assets/edo-silk.glb" },
					"edo-pail": { "$asset": "../../src/parts/edo/assets/edo-pail.glb" },
					"edo-bucket": { "$asset": "../../src/parts/edo/assets/edo-bucket.glb" },
					"edo-lantern": { "$asset": "../../src/parts/edo/assets/edo-lantern.glb" }
				}, "files": {} } },
				{ "for": "name", "of": "=Object.keys(urls)", "do": [{ "set": { "files[name]": { "$await": "=new T.FileLoader().setResponseType('arraybuffer').loadAsync(urls[name])" } } }] },
				{ "let": { "town": { "$": ["edoBlocks", { "$await": { "$": ["edoModels", "=files"] } }, { "value": null }] } } },
				{ "note": "地区0と、その西と東の3地区を一度に組む。番地は BigInt で渡す。版 edo-walk-2 は目印と8種の店がある" },
				["town.update", 7, "=0n", "=new T.Vector3(0, 1.6, 0)", true, "edo-walk-2"],
				{ "note": "地面の上の面が y = 0 なので、床と重ならないように少し持ち上げる" },
				{ "set": { "town.group.position.y": 0.4 } },
				["scene.add", "=town.group"]
			]
		}
	]
}
```

- `"=0n"` を `"=21n"` にすると、21地区先の別の店並みになる。
- `"town.update", 7,` を `"town.update", 32,` にすると、同じ番地でも違う地割りと店になる。
- `"edo-walk-2"` を `"edo-walk-1"` にすると、火の見櫓などの目印が無くなり、店は紙問屋と呉服店になる。

<!-- 確かめた版 25fdc8 -->
