# 手押しの警笛（ポンプ式の霧笛）

紺の筒の上に木の握りのポンプが付き、横へ真鍮色のラッパが開く。水差しほどの大きさで、手に持てる。

- 使える所: JSON の台本
- 別名: 警笛、手押し警笛、霧笛、汽笛の代わり、ホーン、ラッパ、ポンプ式の笛、合図の道具、船の道具、楽器のような笛、警告の笛、fog horn、signal horn、hand horn
- 向く: 船が自分の笛を失い、甲板で係の人が小さな警笛を手にして見せる場面
- 向かない: ポンプを押して鳴らす手の動きを見せる場面（出来事は持つ・置くだけ）
- 置き方: `stages/ship-deck`（`kind` は `iwo-jima`）の `deck-door` に立つ人に、初めから持たせる
- 撮り方: 持つ人を狙う膝までの寄りでラッパまで入る。胸までの寄りは下が切れて、握りしか映らない
- 近い物: 同じ船の話で手に持つ計算の道具は `props/calculator`

甲板で、日誌の係が手押しの警笛を持って見下ろす台本。このまま動く。

```json
{"format": 2, "title": "小さな警笛", "seed": 1, "stages": {"deck": {"name": "甲板", "like": "ship-deck", "values": {"kind": "iwo-jima"}}}, "cast": [{"id": "logger", "name": "日誌の係", "person": {"seed": 3, "sex": 0, "age": 26, "costume": "today.worker"}}], "props": [{"id": "horn", "name": "手で押す警笛", "prop": "hand-horn"}], "scenes": [{"id": "s1", "title": "小さな警笛", "stage": "deck", "time": "day", "seen": "as-film", "begins": {"at": {"logger": "deck-door", "horn": "logger"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "logger", "size": "knees"}, {"id": "e2", "do": "look", "who": "logger", "at": "horn"}, {"id": "e3", "do": "say", "who": "logger", "text": "あるのは、この小さな警笛だけ。"}]}, {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "logger", "size": "knees"}, {"id": "e5", "do": "look", "who": "logger", "at": "horn"}, {"id": "e6", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-845098 -->
