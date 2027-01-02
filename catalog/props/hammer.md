# 片手で持つ大きな槌（ハンマー・木槌・雷神の槌）

四角い大きな頭に木の柄を通した槌。長さ約55 cm、頭の幅約20 cm。初めは青黒い鉄の頭と濃い茶の柄で、淡い平塗りの簡素な絵柄。北欧の雷神の槌にも使える。

- 使える所: JSON の台本
- 別名: 槌、つち、ハンマー、金づち、大槌、木槌、きづち、鉄槌、雷神の槌、ミョルニル、トールのハンマー、北欧神話の槌、鍛冶場の槌、道具、武器、hammer、mallet、Thor hammer、thunder hammer、Mjolnir
- 向く: 雷の神が槌を振る、打ち下ろすなどして雷を呼ぶ場面、職人や鍛冶屋が槌を手に提げて話す場面、相手に槌を渡す場面
- 向かない: かじ屋が熱い鉄を打ち続ける手元は `props/smithanvil`（金床と槌が一緒になっている）
- 置き方: 床に寝かせ、持つ人と同じ立ち位置にする。作品では `stages/log-yard`、`stages/mountain-trail`、中世風の `stages/room` で使う
- 持ち方: 片手で柄の端を握り、体の横に提げる
- 撮り方: 床から拾うのは上から前向きの全身、振るのは全身。提げて話すのは、槌を狙い人も入れるひざから上の寄り。胸から上では槌が画面の外
- 時間: 振るのは2.8秒。腰を落として振り下ろす。同じ拍で槌に雷を落とすと、槌が青白く光って放電する
- 注意: 金床を打つ場面は、`props/smithanvil` に付いた金づちを `handle` で打たせる。この槌を同じ立ち位置で振ると、金床の台が人の下半身に重なる

| 値 | 姿 |
| --- | --- |
| `stuff` の `iron`・`oak`・`gold` | 頭が青黒い鉄、茶色の木、くすんだ金色 |
| `shape` の `square`・`round` | 頭が角ばった箱形、丸い筒形 |
| `wood` の `oak`・`walnut`・`beech` | 柄の色だけ変わる |

丸太の家の庭で、トールが槌を拾い、振って雷を呼ぶ台本。

```json
{ "format": 2, "title": "槌を振って雷を呼ぶ", "seed": 1,
  "stages": {"yard": {"name": "神々の村", "like": "log-yard", "values": {"snow": 0.2, "centre": "none", "houses": "sides", "trees": "none", "benches": 0, "beyond": "mountains"}}},
  "cast": [
    {"id": "thor", "name": "トール", "person": {"seed": 3010, "sex": 1, "age": 36, "costume": "medieval.northman", "blend": "northEuropean", "look": {"hair": "copper", "beard": "full"}, "body": {"muscle": 2, "height": 2}}}],
  "props": [{"id": "hammer", "name": "ハンマー", "prop": "hammer", "values": {"long": 0.5, "head": 0.24}}],
  "scenes": [{ "id": "s1", "title": "槌を振って雷を呼ぶ", "stage": "yard", "time": "day", "seen": "as-film", "begins": {"at": {"thor": "centre", "hammer": "centre"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "thor", "size": "whole", "height": "above", "from": "front"},
        {"id": "e2", "do": "pickUp", "who": "thor", "what": "hammer"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "hammer", "with": "thor", "size": "knees"},
        {"id": "e4", "do": "say", "who": "thor", "text": "このハンマーがあれば、こわいものはない。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "thor", "size": "whole", "height": "low", "shakes": true},
        {"id": "e6", "do": "use", "who": "thor", "what": "hammer", "how": "swing"},
        {"id": "e7", "do": "cast", "how": "thunder", "on": "hammer"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "thor", "size": "whole"},
        {"id": "e9", "do": "say", "who": "thor", "text": "どうだ。"}] }] }] }
```

- 木槌にする: `values` に `"stuff": "oak", "shape": "round"` を足す
- 雷を外す: `cast` の出来事を消す

<!-- 確かめた版 2-e25fc0 -->
