# 戦列歩兵の斉射、銃剣突撃と白兵戦

赤と青の戦列歩兵が平原に並ぶ。士官が剣を振り下ろす。銃口から火が噴き、横風に白い煙が流れる。前列の兵が倒れると、二列目の兵が脇を回って空いた所に入る。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 戦列歩兵、マスケット銃、再装填、さく杖、銃剣突撃、駆け足、白兵戦、乱戦、銃剣を払う、銃床で殴る、助太刀、士官、指揮官、合図、bayonet parry、butt strike、退却、追撃、bayonet charge、musket reload、斉射、一斉射撃、発砲、応射、銃煙、黒色火薬、軍帽、シャコー帽、行進、歩兵の戦列、line infantry、musket volley
- 向く: 士官の合図で、列のあちこちから少しずつずれて火が上がる場面。仲間が倒れた場所に歩み出て撃ち返す場面。再装填でさく杖を押し込む場面。走り込んで銃剣を突き出す場面。相手の銃剣を払い、銃床で殴り返す場面。隣の味方が割り込んで戦う相手が替わる場面
- 向かない: 同じ兵が三発以上撃つ長い銃撃戦
- 置き方: 平原の地面が y = 0。作例の前列は行進を終えると x = −21.6 m と x = 21.4 m に並び、互いに向き合う
- 撮り方: 列の端から斜めに見ると、銃口の火が奥から手前へ走るのが分かる
- 近い物: 遠景の行進なら `props/ranks`。弓と盾で戦うなら `film/battle/index`
- 作例: [二列目](../../../works/second-rank/main.json)に、三列の歩兵が応射する場面がある

`works/<作品名>/` に置く例。青服の三人が銃を上げ、赤服の一人が倒れる。

```json
{
	"format": "film",
	"needs": {"../../film/muskets/index": ["battalions"]},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{"let": {"rank": {"files":3,"ranks":1,"spacing":1.07,"gap":1.64,"facings":"#dca64a","plume":"#ebe4dd","approach":[0,0.52,0.34],"cast":{}}}},
				{"let":{"score":{
					"duration":4, "wind":[0.4,-0.1], "hour":{"time":"morning","weather":"clear"},
					"units":[
						"=({...rank,id:'blue',at:[-3,1.07],facing:1,coat:'#27496d',salvos:[{at:2.2,until:2.48,files:[2,0]}]})",
						"=({...rank,id:'red',at:[3,1.07],facing:-1,coat:'#a6352b',salvos:[]})"
					],
					"casualties":[{"shot":[0,0,0],"target":[0,0],"fall":"knees"}],
					"looks":[],
					"cuts":[{"at":0,"eye":[0,2,9],"to":[0,1,0],"fov":38}]
				}}},
				{"let":{"soldiers":{"$await":{"$":["battalions","=score",8]}}}},
				["scene.add","=soldiers.root","=soldiers.air"],
				{"give":{"$fn":["t"],"do":[["soldiers.draw","=t"]]}}
			]
		}
	]
}
```

<!-- 確かめた版 8623bb -->
