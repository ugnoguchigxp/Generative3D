# 葉の付いたにんじん（手に持って見せる・かじる・馬にやる）

橙色の細長い根に緑の葉が付いた、大人の前腕ほどのにんじん。片手で太い端を持つ。馬が食べると手元に葉が残り、人がかじると短くなる。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: にんじん、人参、ニンジン、キャロット、野菜、根菜、食べ物、食材、馬のえさ、carrot、vegetable、food
- 向く: 馬にごほうびを食べさせる場面。畑でとれたにんじんを相手に見せる場面。人がにんじんをかじる場面
- 向かない: 土から引き抜く場面と、包丁で刻む料理の場面（どちらの動きも無い）
- 置き方: 持って始めるなら、置き場を持つ人にする。床では人の立ち位置に置くと拾える。馬にやるなら `stages/apartment-court` で馬は ring、人は `by-the-horse`
- 撮り方: 馬との場面は、話す組を `from` が front の膝の寄り、食べさせる組を side にすると顔が映る。向きを指定しない膝の寄りは人の背中になった
- 注意: 全身や膝の寄りでは小さい。見せる動きと食べさせる動きでは、手の下に隠れやすい
- 近い物: 馬に食べさせる別の食べ物は `props/apple` と `props/bread`

`long` は根の長さ、`thick` は太さ、`tops` は葉の長さで、0なら葉が無くなる。

人が馬ににんじんをやる台本。このまま動く。

```json
{ "format": 2, "title": "ごほうびのにんじん", "seed": 1,
  "stages": {"yard": {"name": "中庭", "like": "apartment-court"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}],
  "props": [{"id": "hans", "name": "馬", "prop": "horse"}, {"id": "carrot", "name": "にんじん", "prop": "carrot"}],
  "scenes": [{ "id": "s1", "title": "ごほうびのにんじん", "stage": "yard", "time": "day", "seen": "as-film",
    "begins": {"at": {"hans": "ring", "ann": "by-the-horse", "carrot": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest", "with": "hans", "from": "front"}, {"id": "e2", "do": "say", "who": "ann", "text": "よくできたね。ごほうびだよ。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees", "with": "hans", "from": "side"}, {"id": "e4", "do": "act", "what": "hans", "how": "eat", "at": "ann"}, {"id": "e5", "do": "use", "who": "ann", "what": "carrot", "how": "show", "on": "hans"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "size": "knees", "with": "hans", "from": "front"}, {"id": "e7", "do": "say", "who": "ann", "text": "明日も、がんばろうね。"}]} ] }] }
```

- 人が食べる: 馬と `act` を外し、`use` を `{ "do": "use", "who": "ann", "what": "carrot", "how": "eat" }` にする。「ごほうびだよ」などの台詞も替える
- 相手に見せる: 馬と `act` を外して人を `by-the-horse-beside` に立たせ、`use` の `on` と `shot` の `with` をその人にする。見せる組は胸の寄りで `from` を side にする（正面からは、にんじんが背中に隠れる）。台詞も相手に合わせる

<!-- 確かめた版 1-380ee3 -->
