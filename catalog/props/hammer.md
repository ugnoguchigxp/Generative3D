# 片手で持つ槌（石彫の小槌・ハンマー・木槌・鉄槌）

四角い大きな頭に木の柄を通した槌。長さ約55 cm、頭の幅約20 cm。初めは青黒い鉄の頭と濃い茶の柄で、淡い平塗りの簡素な絵柄。頭を小さな筒形にして柄を短くすると、石工用の小槌になる。

- 使える所: JSON の台本
- 別名: 石工の槌、彫刻用ハンマー、小槌、石彫、sculptor mallet、槌、つち、ハンマー、金づち、打つ道具、大槌、木槌、きづち、鉄槌、石工用ハンマー、鍛冶場の槌、鍛冶槌、ヘパイストスの槌、ヘパイストスの鍛冶槌、ヘファイストスの鉄槌、打撃工具、武器、hammer、mallet、thunder hammer、北欧神話の神具、トールのハンマー、ミョルニル、ミョルニルの槌、トールの槌、雷神の槌、Mjolnir、Mjölnir
- 向く: 石工が短い鉄槌を拾って振り下ろす場面、職人が木槌を片手に提げて話す場面、鍛冶神ヘパイストスが鉄槌を腰の横に下げて立つ場面、トールが金の帯と革の輪のある槌を振る場面。落雷の演出も重ねられる
- 向かない: かじ屋が熱い鉄を打ち続ける手元は `props/smithanvil`（金床と槌が一緒になっている）
- 置き方: 床に寝かせ、持つ人と同じ立ち位置にする。作品では `stages/log-yard`、`stages/mountain-trail`、中世風の `stages/room` で使う
- 持ち方: 片手で柄の端を握り、体の横に提げる
- 撮り方: 床から拾うのは上から前向きの全身、振るのは全身。提げて話すのは、槌を狙い人も入れるひざから上の寄り。胸から上では槌が画面の外
- 時間: 振るのは2.8秒。腰を落として振り下ろす。同じ拍で槌に雷を落とすと、槌が青白く光って放電する
- 注意: 金床を打つ場面は、`props/smithanvil` に付いた金づちを `handle` で打たせる。この槌を同じ立ち位置で振ると、金床の台が人の下半身に重なる

| 値 `shape` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `square` | 角槌 | 鍛冶槌、ヘパイストスの槌、Hephaestus、smith's hammer | 四角い頭に木の柄。鍛冶神の鉄槌は `long` を0.43、`head` を0.147にして、濃い茶の柄に青黒い頭を付ける |
| `round` | 石工の小槌 | 石彫の槌、丸槌、sculptor mallet | 頭が筒形。石工の短い鉄槌は `long` を0.34、`head` を0.11にする |
| `mjolnir` | ミョルニル | トールの槌、雷神の槌、Mjölnir、Mjolnir | 頭の両端に金の帯、側面に菱形、柄尻に革の輪が付く。短い柄は `long` を0.38、`head` を0.21にする |

色だけの値: 頭の `stuff` は `iron` が青黒い鉄、`oak` が茶色の木、`gold` がくすんだ金色。柄の `wood` は `walnut` が濃い茶、`oak` と `beech` が薄い茶。

庭で石工が小槌を拾い、振り方を見せる台本。

```json
{ "format": 2, "title": "石工の小槌を振る", "seed": 1,
  "stages": {"yard": {"name": "作業場の庭", "like": "log-yard", "values": {"snow": 0.2, "centre": "none", "houses": "sides", "trees": "none", "benches": 0, "beyond": "mountains"}}},
  "cast": [
    {"id": "mason", "name": "石工", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "hammer", "name": "石工の小槌", "prop": "hammer", "values": {"long": 0.34, "head": 0.11, "shape": "round"}}],
  "scenes": [{ "id": "s1", "title": "石工の小槌を振る", "stage": "yard", "time": "day", "seen": "as-film", "begins": {"at": {"mason": "centre", "hammer": "centre"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "mason", "size": "whole", "height": "above", "from": "front"},
        {"id": "e2", "do": "pickUp", "who": "mason", "what": "hammer"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "hammer", "with": "mason", "size": "knees"},
        {"id": "e4", "do": "say", "who": "mason", "text": "柄の端を持ちます。振り方を見てください。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "mason", "size": "whole", "height": "low"},
        {"id": "e6", "do": "use", "who": "mason", "what": "hammer", "how": "swing"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "mason", "size": "whole"},
        {"id": "e8", "do": "say", "who": "mason", "text": "こうして振り下ろします。"}] }] }] }
```

- 木槌にする: `values` に `"stuff": "oak"` を足す
- 雷を落とす: 3拍目の `events` に `{"id": "flash", "do": "cast", "how": "thunder", "on": "hammer"}` を足す

<!-- 確かめた版 2-7b5cb2 -->
