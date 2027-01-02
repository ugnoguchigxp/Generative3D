# 事務所の固定電話の受話器（コードでつながる、手に持つ受話器）

両端がふくらんだ白っぽい受話器で、手に持つと、らせんのコードが下へ伸びる。長さは約21 cm。
人が片手で耳に当てて話す。簡素な絵柄の、今の事務所の物。

- 使える所: JSON の台本
- 別名: 受話器、固定電話、事務所の電話、会社の電話、内線、外線、電話に出る、電話を受ける、通話、オフィス、コード付き電話、handset、receiver、telephone
- 向く: 事務所で社員が受話器を耳に当てて話す場面、机の電話機からコードが伸びる受話器を持つ人を見せる画
- 向かない: コードの無い電話を持ち歩いて話す場面（`props/phone`）
- 置き方: `stages/room`（幅8・奥行き5.4・高さ2.8）の `behind-table` に、人と `props/deskphone` を置き、受話器は初めから人に持たせる
- 撮り方: 人を狙う胸までの寄りで顔、耳元の受話器、コードが入り、膝までの寄りで机の電話機も入る
- 注意: コードは、同じ立ち位置に置いた `props/deskphone` から伸びる。`props/deskphone` が無いとコードも無い
- 近い物: ダイヤル式の置くだけの電話は `props/rotary-phone`

事務所で、受話器を持った人が電話で話す台本。このまま動く。

```json
{ "format": 2, "title": "事務所の電話", "seed": 1,
  "stages": {"office": {"name": "事務所", "like": "room", "values": {"wide": 8, "deep": 5.4, "high": 2.8}}},
  "cast": [{"id": "clerk", "name": "社員", "person": {"seed": 7663, "sex": 0, "age": 30, "costume": "today.office"}}],
  "props": [{"id": "body", "name": "電話機", "prop": "deskphone"}, {"id": "handset", "name": "受話器", "prop": "receiver"}],
  "scenes": [{ "id": "s1", "title": "事務所の電話", "stage": "office", "time": "day", "seen": "as-film",
    "begins": {"at": {"clerk": "behind-table", "body": "behind-table", "handset": "clerk"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "clerk", "size": "knees"},
        {"id": "e2", "do": "narrate", "text": "事務所に電話がかかりました。"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "clerk", "size": "chest"},
        {"id": "e4", "do": "use", "who": "clerk", "what": "handset", "how": "call"},
        {"id": "e5", "do": "say", "who": "clerk", "text": "はい、営業の係です。"} ] } ] }] }
```

<!-- 確かめた版 1-0ba403 -->
