# 畦を切って田へ水を通す用水路と落とし板の水門

底と法面のある水路の脇に、溝を付けた石の柱と、金具を付けた木の落とし板を立てる。板が上がると、その下から田の方へ水が続く。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 水門、水口、取水口、分水、用水路、導水路、灌漑、落とし板、堰板、護岸、sluice、irrigation ditch、stoplog gate
- 向く: 板の高さを変えて、上流から田へ水が通る所を寄って撮る。曲がった水路を見下ろす。
- 向かない: 大きな河川の堰やダムの放水口の再現。
- 置き方: `ditchPlan` は XZ の折れ線に沿って水路を掘る。幅 `wide` は底の幅、`deep` は岸から底まで。`waterDepth` は底からの水深。`lining` は `earth`、`stone`、`concrete`。
- 段差: 経路の点ごとに岸の標高を `levels` に渡すと、高低差のある水路になる。`irrigate.at` の第2引数で水路の水深を変えられる。
- 置き方: `fieldPlan` の `gate` に畦の辺、幅、敷居の高さ、最大の板の移動距離を渡す。返る `opening` を `sluice` に渡し、同じ値を水路の `inlet.gate` に使う。
- 動く部分: `sluice.at` に秒、開度（0〜1）、上流と下流の標高を渡す。水位差があり、敷居より上に水があると開いた所に水が出る。
- 近い物: `film/farmland/field` は畦と田の中を作る部品。用水路の端に合わせて置ける。
- 撮り方: 岸の近くから斜めに寄ると、板の溝と敷居の前後が入る。

`works/<作品名>/` に置く例。手前の用水路から田へ水を通す。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/farmland": ["fieldPlan", "ditchPlan"],
		"../../film/farmland/field": ["cultivate"],
		"../../film/farmland/irrigation": ["irrigate", "sluice"]
	},
	"gives": ["placed"],
	"do": [{
		"def": "placed", "takes": ["scene"], "do": [
			{ "let": {
				"plan": "=fieldPlan({wide:7.4,deep:9.4,at:[0,-4.7],gate:{edge:'front',wide:1,sill:.02,lift:.46}})",
				"field": "=cultivate(plan,[{kind:'rice',waterDepth:.04}],42)",
				"ditch": "=ditchPlan({path:[[-6,1.02],[4,1.02],[7,2.18]],wide:1.2,deep:.35,slope:.55,bankY:.25,waterDepth:.29,lining:'stone',inlet:{gate:plan.opening,segment:0}})",
				"water": "=irrigate(ditch)",
				"gate": "=sluice(plan.opening)"
			} },
			["scene.add", "=field.object", "=water.object", "=gate.object"],
			{ "give": { "$fn": ["t"], "do": [
				["field.at", "=t"], ["water.at", "=t"],
				["gate.at", "=t", { "open": "=Math.min(1,t/4)", "upstream": "=ditch.upstreamY", "downstream": 0.04 }]
			] } }
		]
	}]
}
```

<!-- 確かめた版 6495f5 -->
