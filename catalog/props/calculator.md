# 電卓（大きなキーの手のひら計算機）

紺の薄い箱に、白っぽい大きなキーと茶色の列が並び、上に淡い色の表示窓がある。持つ人の側へ寝かせて両手で持つ。キーに字は無い。

- 使える所: JSON の台本
- 別名: 電卓、でんたく、計算機、電子計算機、卓上計算機、ポケット電卓、手のひら計算機、計算する道具、数を足す、計算の道具、calculator、adding machine、pocket calculator
- 向く: 船橋で班長が記録係に電卓を手渡して足し算を頼む場面、受け取った人が手元の電卓を見る場面
- 向かない: 画面に数や式を出す場面（字と数は入っていない）。数を出すなら作品の JSON で `film/counting/machine` の `pocket`
- 置き方: `stages/ship-bridge`（`kind` は `iwo-jima`）では `bridge-chart` と `bridge-chart-beside` の2人が向き合うと手渡せる
- 撮り方: キーと窓は、電卓を狙う上からの接写で大きく映る。2人を狙う膝までの寄りでは細い板にしか見えず、持つ人の背中からは体に隠れる

班長が記録係に電卓を渡し、記録係が受け取る台本。このまま動く。

```json
{"format": 2, "title": "電卓を渡す", "seed": 1, "stages": {"bridge": {"name": "船橋", "like": "ship-bridge", "values": {"kind": "iwo-jima"}}}, "cast": [{"id": "chief", "name": "班長", "person": {"seed": 1, "sex": 0, "age": 48, "costume": "work.guard"}}, {"id": "recorder", "name": "記録係", "person": {"seed": 5, "sex": 1, "age": 30, "costume": "today.worker"}}], "props": [{"id": "calc", "name": "電卓", "prop": "calculator"}], "scenes": [{"id": "s1", "title": "電卓を渡す", "stage": "bridge", "time": "day", "seen": "as-film", "begins": {"at": {"chief": "bridge-chart", "recorder": "bridge-chart-beside", "calc": "chief"}, "faces": {"chief": "recorder", "recorder": "chief"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "chief", "with": "recorder", "size": "knees"}, {"id": "e2", "do": "look", "who": "chief", "at": "calc"}, {"id": "e3", "do": "say", "who": "chief", "text": "ほら、これを足してくれ。"}]}, {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "chief", "with": "recorder", "size": "knees"}, {"id": "e5", "do": "give", "who": "chief", "what": "calc", "to": "recorder"}]}, {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "calc", "size": "close", "height": "above"}, {"id": "e7", "do": "look", "who": "recorder", "at": "calc"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-f461e9 -->
