# 馬場の走路を挟む芝と広葉樹

黄緑の芝に枯れ草が混じり、風に合わせて穂先が揺れる。幹に縦の溝が入った木は、太い枝から細かく枝分かれし、葉の間から空が見える。近くの木が二本あり、柵の奥に連なる木立も置ける。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 牧場、芝と木、街路樹、草の揺れ、草原、草地、草むら、芝生、並木、木陰、樹皮、馬の走路、競馬場、grass、turf、oak、grove、meadow
- 向く: 朝の草原で馬と並走し、木陰を横切る蹄を追う場面。夕方に馬を見送って、揺れる草と木を残す画。
- 向かない: 土の道や柵、丘と夕空まで必要なら[馬場全体](../../../works/horse-in-motion/meadow.json)を使う。
- 置き方: 地面は高さ0。z 軸に沿って中央に幅約3 mの走路が空く。木の原点は幹の根元で、等倍の樹高は約9.1 m。二本は同じ位置に出るので離して置く。
- 遠景: 木立の幹は走路の中心から +x 側へ27〜57 mの範囲に並ぶ。走路のすぐ脇に立てるなら、手前用の木を一本使う。
- 撮り方: −x 側の走路沿いは芝を短く刈ってある。ここから低く撮ると、地面と蹄のすきまが見える。
- 注意: 芝は視点の近くだけに生える。下に地面を敷き、影を有効にして、視点と走行距離と秒を毎コマ渡す。
- 近い物: 別の配置にするなら、元の共通部品の[芝](../../../src/parts/grass/three.ts)と[街路樹](../../../src/parts/trees/street.ts)。

`works/<作品名>/` に置くファイル。平らな床の上で、走路の脇に一本を0.45倍で立てる。

```json
{
	"format": "film",
	"needs": {
		"three": ["DirectionalLight", "FogExp2"],
		"../../works/horse-in-motion/vegetation": ["oaks", "turf"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "sun": "=new DirectionalLight(0xffe5bb, 2)", "tree": "=oaks()[0]" } },
				["sun.position.set", 7, 9, -4],
				{ "set": { "sun.castShadow": true, "scene.fog": "=new FogExp2(0xf4d6ab, 0.015)" } },
				{ "let": { "grass": "=turf(sun, scene.fog)" } },
				["tree.position.set", 2.7, 0, -1],
				["tree.scale.setScalar", 0.45],
				["scene.add", "=tree", "=grass.mesh", "=sun"],
				{ "note": "描画に使う視点で芝を更新する。定点なので走行距離は0" },
				{ "give": { "$fn": ["t"], "do": [
					{ "set": { "scene.onBeforeRender": "=(renderer, stage, camera) => grass.set(camera, 0, t)" } }
				] } }
			]
		}
	]
}
```

<!-- 確かめた版 e5eb32 -->
