# 木の三脚に載せた蛇腹の写真機

木枠の間にえんじ色の蛇腹があり、正面の真鍮の筒に黒く光るレンズが収まる。背中には、金色の取っ手が付いた写真板の枠を上から差し込める。1870年代のカリフォルニアの写真技師を描くための模型で、寸法、木の色、三脚の形は想像。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 大判カメラ、古いカメラ、昔のカメラ、写真撮影機材、木製カメラ、蛇腹カメラ、感光板、三脚、plate camera、bellows camera、field camera
- 向く: マイブリッジの初期の実験を再現し、写真家が走る馬を一枚ずつ撮る場面。次の撮影のために写真板を差し込む手元に寄る画。
- 向かない: 光が穴を通り、景色が上下さかさに映るしくみを見せる実験には `props/pinholebox`。
- 置き方: 原点はレンズの軸上で、正面は +z。原点を床から1.19 m上げると三脚が接地する。枠を下ろした姿で幅約64 cm、奥行き約59 cm、高さ約1.38 m。
- 人の立つ所: 本編の技師は写真機の真下から −x へ31 cm、−z へ58 cmの位置に立ち、右手で取っ手をつまむ。
- 撮り方: レンズと蛇腹は斜め前から両方見える。取っ手を持つ指は背面側から見下ろして撮る。
- 近い物: 撮影に使う糸と電磁石も一緒に並べるなら [連続撮影装置](track.md)。

`works/<作品名>/` に置くファイル。2秒かけて写真板の枠を背面の溝に21 cm下ろす。

```json
{
	"format": "film",
	"needs": {
		"../../film/workshop": ["texture"],
		"../../works/horse-in-motion/plate-camera": ["finishes", "lensHeight", "plateCamera", "plateHolder"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "m": "=finishes(texture(1878, true))", "body": "=plateCamera(m)", "holder": "=plateHolder(m)" } },
				{ "set": { "body.position.y": "=lensHeight", "holder.position.z": -0.258 } },
				["body.add", "=holder"],
				["scene.add", "=body"],
				{ "give": { "$fn": ["t"], "do": [
					{ "set": { "holder.position.y": "=0.21 * (1 - Math.min(t / 2, 1))" } }
				] } }
			]
		}
	]
}
```

<!-- 確かめた版 6ffa5b -->
