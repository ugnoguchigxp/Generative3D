# 細く落ちる水と水しぶき

縦に細い水の筋が伸び、表面の反射が上下に動く。着水点に小さな白い輪が広がり、周囲に細かい水滴が跳ねる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 水流、流水、注水、落水、放水、しぶき、飛沫、水滴、波紋、給水、water jet、splash
- 向く: 給水口から水が落ち、床に当たって跳ねる様子を横から見せる。
- 向かない: 岩に囲まれた広い水面には [`works/island-harvest/field`](field.md)。
- 置き方: 落ち始めと着水点の高さを同じ座標系で指定する。例では床から38 cmの高さから約3 mmの高さまで落とす。
- 撮り方: 横からは落差が見える。真上からは水の筋が着水点に重なる。
- 注意: 背景の屈折には水を除いた画が要る。通常の作品では水専用の描画を一度呼び、例の撮影台用の処理と重ねない。

`works/<作品名>/` に置くファイル。撮影台の描画前に水面用の背景を一度取り、秒数で水滴を動かす。

```json
{
	"format": "film",
	"needs": { "../../works/island-harvest/water": ["stream", "renderWet"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "jobs": "=[]", "seconds": 0 } },
				["stream", "=scene", "=jobs", 0, 0.38, 0, 0.003, 0.009],
				{ "note": "通常は毎コマの描画を renderWet に任せる。ここでは外部の撮影台から呼ばれるので再入を防ぐ。" },
				{ "let": { "before": "=scene.onBeforeRender" } },
				{
					"set": {
						"scene.onBeforeRender": {
							"$fn": ["renderer", "world", "camera"],
							"do": [
								{ "let": { "hook": "=world.onBeforeRender" } },
								{ "set": { "world.onBeforeRender": "=before" } },
								["renderWet", "=renderer", "=world", "=camera", "=seconds"],
								{ "set": { "world.onBeforeRender": "=hook" } }
							]
						}
					}
				},
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "set": { "seconds": "=t" } },
							{ "for": "tick", "of": "=jobs", "do": [["tick", "={time:t}"]] }
						]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 3c771e -->
