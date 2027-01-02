# 湯を注ぐやかん（上の取っ手を片手で持つ湯沸かし）

丸い胴に短い注ぎ口とつまみの付いた蓋があり、上に木の握りの付いた弓形の取っ手がある。高さは約24 cm。初めは灰色の金属で、平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: やかん、薬缶、湯沸かし、ケトル、鉄瓶、ポット、台所道具、調理器具、湯を注ぐ、kettle、teakettle、pot
- 向く: 朝の台所で、こんろのやかんを取り、食卓のカップにお茶を注ぐ場面。注いだやかんを食卓に置き、客をもてなす場面
- 向かない: 水を汲んで満たす場面（使う動きは注ぐことだけ）。満ちたカップに注ぎ足す場面（台本が止まる）
- 置き方: `stages/kitchen` で、やかんは `cooker`、カップは `dining`。人は `cooker` で取り、`dining` へ歩いて注ぎ、`table-corner` に置く。持つと口は横を向く
- 撮り方: 注ぐ組は見る場所 `medium` で顔と手元が入る。卓上の見る場所は頭が切れる。こんろで取る組は、人を狙う膝の寄りで手元と横顔が入る（胸の寄りでは頭が切れる）
- 近い物: 注がれる側は `props/mug`、やかんを載せるこんろは `props/hob`

`stuff` は色だけが変わり、`tin` は灰色、`enamel` は明るい灰色、`iron` は黒に近い紺、`brass` は茶色。

人がこんろのやかんを取り、食卓のカップに注いで置く台本。このまま動く。

```json
{ "format": 2, "title": "朝のお茶", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}],
  "props": [{"id": "kettle", "name": "やかん", "prop": "kettle"}, {"id": "cup", "name": "カップ", "prop": "mug"}],
  "scenes": [{ "id": "s1", "title": "朝のお茶", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "cooker", "kettle": "cooker", "cup": "dining"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "pickUp", "who": "ann", "what": "kettle"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "wide"}, {"id": "e4", "do": "walk", "who": "ann", "to": "dining"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "medium"}, {"id": "e6", "do": "use", "who": "ann", "what": "kettle", "how": "pour", "on": "cup"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e8", "do": "say", "who": "ann", "text": "熱いうちに、どうぞ。"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "shot": "medium"}, {"id": "e10", "do": "putDown", "who": "ann", "what": "kettle", "at": "table-corner"}]} ] }] }
```

- 鉄瓶にする: `kettle` の `values` を `{ "stuff": "iron" }` にする

<!-- 確かめた版 2-9ab752 -->
