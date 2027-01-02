# 事務所の机に置く電話機（番号のキーと小さな画面）

薄い灰色の平たい電話機で、数字のキーが12個、緑色の小さな画面、赤いボタンが並ぶ。画面の奥に受話器を置く所がある。
今の会社で使う型で、高さ6 cmほどと低い。受話器は別の小道具で、同じ所に置くと巻いたコードでつながる。

- 使える所: JSON の台本
- 別名: 電話機、固定電話、事務電話、ビジネスフォン、内線電話、卓上電話、プッシュホン、会社の電話、船橋の電話、通話、通信、オフィス、desk phone、office telephone、landline
- 向く: 事務所で社員が席に座り、受話器を取って電話に出る場面、船の艦橋の海図台で連絡を取る場面
- 向かない: 手に持って歩く電話の場面（持てない）。携帯電話は `props/phone`
- 置き方: `stages/room` の `behind-table`（受話器も同じ所）。人は座って取る。艦橋なら `stages/ship-bridge` の `chart-table-far`
- 撮り方: 人の膝までの寄りを横から撮ると小さく写る。電話機の接写を上から撮るとキーと画面が見えるが、字は座る人向きで逆さになる
- 注意: 舞台に作り付けの机にだけ置ける。小道具の台には載らない
- 近い物: 受話器だけは `props/receiver`

社員が席に着き、受話器を取って電話に出る台本。このまま動く。

```json
{ "format": 2, "title": "事務所の電話", "seed": 1,
  "stages": {"office": {"name": "事務所", "like": "room", "values": {"wide": 8, "deep": 5.4, "high": 2.8}}},
  "cast": [
    {"id": "clerk", "name": "社員", "person": {"seed": 7663, "sex": -1, "age": 30, "costume": "today.office"}}],
  "props": [{"id": "body", "name": "電話機", "prop": "deskphone"},
    {"id": "receiver", "name": "受話器", "prop": "receiver"}],
  "scenes": [{ "id": "s1", "title": "事務所", "stage": "office", "time": "day", "seen": "as-film",
    "begins": {"at": {"clerk": "behind-table", "body": "behind-table", "receiver": "behind-table"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "clerk", "size": "knees", "from": "side"},
        {"id": "e2", "do": "sit", "who": "clerk", "on": "table-seat"},
        {"id": "e3", "do": "narrate", "text": "午後の事務所です。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "body", "size": "close", "height": "above"},
        {"id": "e5", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "clerk", "size": "chest"},
        {"id": "e7", "do": "pickUp", "who": "clerk", "what": "receiver"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "on": "clerk", "size": "chest"},
        {"id": "e9", "do": "use", "who": "clerk", "what": "receiver", "how": "call"},
        {"id": "e10", "do": "say", "who": "clerk", "text": "はい、営業の係です。"} ] } ] }] }
```

<!-- 確かめた版 1-f7eee0 -->
