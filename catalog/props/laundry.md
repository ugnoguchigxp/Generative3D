# 両手で集めて持つ洗濯物（洗う布・衣類1枚）

細長い丸みのある布の塊が、三つほど重なった形で、幅は大人の両手の間ほど（約30 cm）。初めの色は白。
人が両端を両手で持って運び、水の中でこする。服の形はしていない簡素な絵柄で、時代は選ばない。

- 使える所: JSON の台本
- 別名: 洗濯物、洗い物、洗濯、布きれ、衣類、衣服、着物、汚れ物、ぬれた布、washing、laundry、cloth、clothes
- 向く: 家事の場面で、女が川の水辺の洗い場で洗濯物を拾い、こすって洗う。水を張ったたらいで洗う場面
- 向かない: 布を広げる、干す、たたむ場面（形は塊のまま変わらない）。台所のふきんで拭くなら `props/dish-towel`
- 置き方: `stages/river-bank` は、人も洗濯物も `washing-place`。たらいで洗うなら、人が手に持った状態で始める
- たらい: `stages/room` の `behind-table` に人、`table-middle` に水を張った `props/tub`。机は残す
- 撮り方: 洗う間は人を狙った引きにする。全身の寄りでは、かがんだ頭や手が下で切れる。持ち上げた姿は膝上で映る
- 時間: 洗うのは水辺で約9秒（しゃがむ分を含む）。洗い終えると立って、布を両手に持ったまま残る
- 注意: 洗っても色や形は変わらない。汚れが落ちたことは台詞で言う

色は値 `stuff`。`sheet` は白、`cotton` は薄い灰色、`cotton-blue` は紺、`linen` は青。値 `wide`（0.24〜0.44）は両手の間の幅。

女が川の洗い場で洗濯物を拾い、洗って、置く台本。このまま動く。

```json
{ "format": 2, "title": "川で洗う", "seed": 1,
  "cast": [
    {"id":"yae","name":"やえ","person":{"seed":5,"sex":0,"age":34,"costume":"oldJapan.villager"}}],
  "props": [
    {"id":"cloth","name":"洗濯物","prop":"laundry"}],
  "scenes": [{ "id": "s1", "title": "川で洗う", "stage": "river-bank", "time": "day", "seen": "as-film",
    "begins": {"at":{"yae":"washing-place","cloth":"washing-place"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"yae","with":"cloth","size":"whole"},{"id":"e1-1","do":"pickUp","who":"yae","what":"cloth"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"yae","with":"cloth","size":"far"},{"id":"e2-1","do":"use","who":"yae","what":"cloth","how":"wash"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"yae","size":"knees"},{"id":"e3-1","do":"say","who":"yae","text":"よし、汚れが落ちた。"}] },
      { "id": "b4", "events": [{"id":"e4-0","do":"shot","on":"yae","with":"cloth","size":"whole"},{"id":"e4-1","do":"putDown","who":"yae","what":"cloth"}] }] }] }
```

- 青い布にする: `cloth` に `"values": { "stuff": "cotton-blue" }` を足す

<!-- 確かめた版 1-f137fd -->
