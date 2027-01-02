---
name: film-edit
description: 複数カットの順序や尺、素材内の開始位置、候補、字幕を編集するときに使う。
---

# コマ単位でつなぐ

`main.json` の `film` に、つなぐ素材を並べる。

```json
{
	"format": "film",
	"film": {
		"fps": 24,
		"size": [1920, 1080],
		"cuts": [
			{ "file": "./door.json", "offset": 12, "frames": 48 },
			{ "file": "./face.json", "offset": 0, "frames": 60, "take": "soft" }
		]
	}
}
```

`file` は編集ファイルからの相対パス。`offset` は素材で飛ばすコマ数、`frames` は使うコマ数。`take` はその素材の候補名。素材ごとに寸法と fps を揃える。単独の Film または台本 JSON を指定できる。入れ子は使えない。

`bun run film contact works/<作品名>/main.json --at 1.96,1.99,2,2.04` のように、境目の前後の秒を並べ、手前の最終コマと次の先頭を見比べる。編集後の秒と `localFrame` を確認する。字幕は素材の `subtitle({time})` で表示中だけ文字列を返す。重ね合わせる場面は1つの Film 内で両方の時刻を評価して合成する。
