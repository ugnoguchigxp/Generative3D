# ロック画面が光るスマートフォン

細長い薄い板の電話で、画面に時刻「18:06」と山並みの絵が出る。背面は青灰色で、レンズが3つある。
長さ約15 cm の今の物で、画面の表示は変わらない。

- 使える所: JSON の台本
- 別名: スマートフォン、スマホ、携帯電話、携帯、モバイル、画面、ロック画面、待ち受け、時刻を見る、通知、アプリ、写真、smartphone、mobile phone、cellphone
- 向く: 会社員がスマホの時刻を見て、帰り支度を思い立つ場面
- 向かない: 耳に当てて話す場面（持つと置くだけ）。`props/phone` を使う
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` で、人に初めから持たせる
- 撮り方: 人を狙う膝までの寄りで顔と手元が入る。物を狙う接写で時刻が読める。両手に隠れるのは下の3分の1だけ
- 注意: 人は腰の前で両手で持つので、人を狙う胸までの寄りでは電話がほとんど写らない
- 近い物: `props/flip-phone` は開閉する携帯。`props/first-iphone` は丸いボタンのある2007年の初代

人がスマホを持って時刻に気づく台本。このまま動く。

```json
{ "format": 2, "title": "時刻を見る", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 8, "deep": 7}}},
  "cast": [{"id": "ann", "name": "美咲", "person": {"seed": 3, "sex": 0, "age": 27, "costume": "today.office"}}],
  "props": [{"id": "it", "name": "スマホ", "prop": "smartphone"}],
  "scenes": [{ "id": "s1", "title": "時刻を見る", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle", "it": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "もう六時。そろそろ帰らなきゃ。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 2-d4ac07 -->
