# 洗い場の石がある川辺（昔話の川、桜の咲く土手）

草の土手を下る土の道の先に、浅い川と平たい洗い場の石がある。向こう岸は草の土手と林で、土手には桜が咲き、丸い石が水際に並ぶ。季節は4月で、雪の日だけ冬になる。日本の里の川を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 川、河原、川原、川岸、川べり、水辺、小川、浅瀬、洗い場、洗濯場、土手、里の川、昔話の川、桃太郎の川、春の川、川上、riverside、river bank、stream
- 向く: 昔話で、おばあさんが川へ洗濯に来て、上流から何かが流れてくるのを見つける場面。土手の上で二人が川のそばで話す場面
- 向かない: 橋を渡る、泳ぐ、深い川を渡る場面（人が水に入れるのは足首までの浅瀬だけ）。橋の架かる川は `stages/stone-bridge`
- 置き方: 土手の上は `bank`・`bank-beside`、洗濯をする人は水際の石の `washing-place`。流す物は `upstream` に置く（人は行けない）
- 人の後ろ: 土手の上の二人の後ろは木立。相手の肩越しに撮ると、桜や川が入る
- 撮り方: 川へ下りる人は `up-the-bank` で上から背中が写る。洗い場の人の顔は `wide`・`medium` で川の側から写る
- 近い物: 山の滝つぼと沢は `stages/waterfall-basin`、寺の庭の池は `stages/garden-pond`
おばあさんが洗い場へ下りると、川上から大きな桃が流れてくる台本。このまま動く。

```json
{"format": 2, "title": "川から桃が来る", "seed": 1, "cast": [{"id": "hana", "name": "おばあさん", "person": {"seed": 3, "sex": 0, "age": 64, "costume": "oldJapan.villager"}}], "props": [{"id": "peach", "name": "大きな桃", "prop": "giant-peach"}], "scenes": [{"id": "s1", "title": "川から桃が来る", "stage": "river-bank", "time": "day", "seen": "as-film", "begins": {"at": {"hana": "bank", "peach": "upstream"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "up-the-bank"}, {"id": "e2", "do": "walk", "who": "hana", "to": "washing-place"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "wide"}, {"id": "e4", "do": "drift", "what": "peach", "along": "river-flow"}]}, {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "medium"}, {"id": "e6", "do": "say", "who": "hana", "text": "おや、大きな桃だこと。"}]}]}]}
```

<!-- 確かめた版 4-d56c75 -->
