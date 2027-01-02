# 差し込み台とつまみ付きの光学フィルター

暗い枠の両面から色ガラスが見え、上に丸い真鍮色のつまみがある。二本脚の受け台にはガイド溝と下端を受ける横桟がある。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 差し込み式光学フィルター、黄緑のガラス、紫のガラス、光学実験の枠、色ガラスの固定台、フィルターホルダー、受け台、ガイド溝、optical filter、filter frame、filter holder
- 向く: つまみを握って台から抜き、別の光路の台に差し込む。試料に入る光を絞るために一枚足す。
- 向かない: 色が変わる光路の説明は[比較図](../../../../works/raman/optics.json)を使う。
- 置き方: 受け台の原点は机の面。光軸は X。枠は幅21 cm、台に収めた枠の中心は机から37.8 cm。
- 撮り方: 斜め上からガラスの面とつまみ、受け台の脚まで入れる。
- 近い物: [カルカッタの実験室](../../../algorithms/india/index.md)の青紫の板は支柱に固定されている。

| `kind` | 見た目と使用場面 |
| --- | --- |
| `green`（既定） | 黄緑のガラス。入射側と観察側で移し替える。 |
| `violet` | 紫のガラス。入射側に追加するフィルターの説明用。 |

机の上に受け台を二つ置き、高さをそろえて黄緑と紫の枠を差し込んだ状態。

```json
{
	"format": "film",
	"needs": {
		"../../film/workshop": ["workshop"],
		"../../works/raman/models/filter-frame": ["filterFrame", "filterStand", "seatedHeight"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "kit": "=workshop()" } },
				["kit.box", "=scene", 6970691, 0, 0.01, 0, 0.42, 0.02, 0.68],
				{
					"for": "[kind, z]",
					"of": [["green", -0.16], ["violet", 0.16]],
					"do": [
						{ "let": { "frame": "=filterFrame(kit,kind)", "stand": "=filterStand(kit)" } },
						["stand.position.set", 0, 0.02, "=z"],
						["frame.position.set", 0, "=.02+seatedHeight", "=z"],
						["scene.add", "=stand", "=frame"]
					]
				}
			]
		}
	]
}
```

<!-- 確かめた版 292a32 -->
