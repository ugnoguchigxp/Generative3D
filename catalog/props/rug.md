# 床に敷くじゅうたん（ペルシャ絨毯・キリム・赤じゅうたん・ヨガマット・畳など）

床や地面に敷く敷物。初めは房の付いた幅約2 mのペルシャ絨毯で、赤と紺の地の中央に丸い花模様がある。値で畳や人工芝にも変わる。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 敷物、じゅうたん、絨毯、カーペット、ラグ、ペルシャ絨毯、キリム、レッドカーペット、赤じゅうたん、毛皮、羊の毛皮、ヨガマット、ござ、畳、玄関マット、人工芝、マット、床材、rug、carpet、mat、tatami
- 向く: 赤い敷物と青い敷物で、目じるしにして、よく似た二つの部屋を見分ける話。赤じゅうたんを歩いて客を迎える場面。部屋の隅に巻いた敷物を置く引っ越しの画
- 向かない: 敷物に座る場面（台本が止まる。座るなら畳の部屋の座布団）。その場で広げる、巻く、空を飛ぶ場面（動かない）
- 置き方: `stages/room`（机を無し（値 table を none）、幅9 m・奥行き8 m）の `floor-middle` に始めから敷く。同じ立ち位置の人は上に立ち、カップなどの小物も一緒に置ける
- 人の立つ所: 幅1.9 m・長さ1.3 mのキリムでは、`floor-middle` の人は上、`floor-middle-beside` の人は外に立つ
- 撮り方: 向きを指定せず敷物を狙う全身を高い位置から撮ると模様の全体が入る。接写は模様の一部と足元になる
- 近い物: 机の下だけに敷くなら `stages/room` の値 rug

| `kind` | 見た目 |
| --- | --- |
| `persian`（初め）・`kilim` | 丸い花模様の絨毯／段々のジグザグ模様の織物 |
| `red-carpet` | 縁に金の細い線がある深紅の長い敷物 |
| `shag`・`sheepskin` | 白灰色の長い毛の敷物。`sheepskin` は丸くて小さい |
| `carpet-tiles`・`foam-mat` | 青灰色の敷物／水色と白の市松 |
| `turf`・`rush-mat`・`tatami` | 緑の人工芝／薄緑のござ／濃い線で区切った畳 |
| `yoga-mat`・`doormat` | 白い線の細長い青いマット／小さい茶色の玄関マット |

値 `pattern` を選ぶと、同じ敷物が無地（`none`）、縞（`stripes`）、市松（`checks`）、小花（`allover`）になる。`form` を `round` にすると丸、`oval` にすると楕円に切れ、模様はそこで途切れる。
値 `lies` は、`end` で片端から巻きかけ、`rolled` で一本の筒、`ruffled` でしわが寄る。

人が赤いキリムの上へ歩いてきて、もう一人に目じるしだと話す台本。このまま動く。

```json
{ "format": 2, "title": "敷物の上で", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none", "wide": 9, "deep": 8, "high": 3.2}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "rug", "name": "赤い敷物", "prop": "rug", "values": {"kind": "kilim", "tone": "wool-wine", "second": "wool-cream", "wide": 1.9, "long": 1.3}}],
  "scenes": [{ "id": "s1", "title": "敷物の上で", "stage": "r", "time": "day", "seen": "as-film",
    "begins": {"at": {"rug": "floor-middle", "ann": "inside-door", "ben": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "rug", "size": "whole", "height": "high"}, {"id": "e2", "do": "walk", "who": "ann", "to": "floor-middle"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "ben"}, {"id": "e4", "do": "say", "who": "ann", "text": "この赤い敷物が、目じるしです。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "chest"}, {"id": "e6", "do": "say", "who": "ben", "text": "なるほど、分かりやすいですね。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "rug", "size": "knees"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

- 絨毯にする: 敷物の `values` を消す
- 赤じゅうたんにする: 敷物の `values` を `{ "kind": "red-carpet", "wide": 1.6, "long": 5 }` にする
- 巻いて置く: `values` に `"lies": "rolled"` を足す（裏が外になり白く見えるので、台詞も替える）

<!-- 確かめた版 1-4d3fd1 -->
