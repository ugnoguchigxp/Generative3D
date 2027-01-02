# 緑に塗った鋳鉄の手押しポンプ

丸い鋳鉄の胴から曲がった吐水口が出る。緑の塗装に光が入り、吐水口の縁とレバーの軸には擦れた地金が見える。吐水口の下には桶のつるを掛ける鉤が付く。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 手押しポンプ、井戸ポンプ、手動ポンプ、水汲み、鋳鉄、ピッチャーポンプ、吐水口、hand pump、pitcher pump、water pump
- 向く: 井戸のそばで、吐水口から人の手へ落ちる水を寄りで映す。
- 向かない: 綱と桶で水をくむ場面には `props/well`。
- 置き方: 地面は高さ0、吐水口は高さ1.2 m。水を出す位置は `outlet` に合わせる。
- 撮り方: 吐水口を斜めから撮ると首元の継ぎ目と鉤が見える。水は [井戸のセット](../../../../works/helen-on-stage/well.json) で合成する。

`works/<作品名>/` に置く例。ポンプのレバーを軸のまわりに少し下げる。

```json
{
	"format": "film",
	"needs": { "../../works/helen-on-stage/models/pump": ["pitcherPump"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "{ lever }": "=pitcherPump(scene)" } },
				{ "set": { "lever.rotation.z": -0.14 } }
			]
		}
	]
}
```

<!-- 確かめた版 aecf9e -->
