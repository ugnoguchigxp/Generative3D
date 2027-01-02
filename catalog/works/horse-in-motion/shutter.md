# マイブリッジの電磁シャッター

木の縦枠の中で、四角い窓のある黒い板が上下にすれ違う。正面右の二つの銅色のコイルの上に留め金があり、下から伸びた金具の先に糸を結ぶ輪がある。1878年の連続写真を説明する模型で、[特許図と講演図](../../../spec/.archived/theater-horse-in-motion-2026-12-29.md#走路の植生と連続撮影の装置)を参考に、寸法と配色は想像で補った。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: カメラのシャッター、写真機の仕組み、露光、電磁石、電気接点、板ばね、シャッター機構、二枚の板、瞬間写真、electromagnetic shutter、photographic shutter、Muybridge
- 向く: レンズの前でシャッターが開閉する仕組みを拡大して見せる場面。馬が糸を引くと接点が動き、電磁石が留め金を外す。
- 向かない: 糸が馬の胸に当たる場所まで引いて見せるときは、糸と写真機の付いた[連続撮影装置](track.md)を使う。
- 置き方: 原点は窓が重なる中心で、正面は +z。幅約33 cm、高さ約60 cm、奥行き約15 cm。写真機に付けるときは本体の原点から +z へ28 cm。
- 動き: 光軸は板の移動の始めと終わりに塞がり、半分で窓が最も広く開く。糸や馬の像は別に置く。
- 撮り方: 正面からは窓越しに向こう側が見える。斜め前からは留め金がコイルに近づく様子を追える。
- 近い物: 三脚やレンズは[蛇腹の写真機](plate-camera.md)に付く。

`works/<作品名>/` に置くファイル。床に枠を立てる。1秒で窓がぴったり重なり、光を遮ったあと、1.5秒で二枚の板が止まる。

```json
{
	"format": "film",
	"needs": {
		"../../film/workshop": ["texture"],
		"../../works/horse-in-motion/plate-camera": ["finishes"],
		"../../works/horse-in-motion/shutter": ["shutter"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "make": "=shutter(finishes(texture(1878, true)))", "gate": "=make()" } },
				{ "set": { "gate.object.position.y": 0.3 } },
				["scene.add", "=gate.object"],
				{ "note": "接点、留め金、板の順に、動きの進み具合を0から1で渡す" },
				{ "give": { "$fn": ["t"], "do": [
					{ "let": { "progress": "=(start, span) => Math.max(0, Math.min(1, (t - start) / span))" } },
					["gate.set", "=progress(0, 0.2)", "=progress(0.2, 0.3)", "=progress(0.5, 1)"]
				] } }
			]
		}
	]
}
```

<!-- 確かめた版 4ec3c5 -->
