# 弦の付いた丸いかご（パン・果物・乾麺を入れる籐のかご）

籐を横に巻いて編んだ丸いかごで、口の上に弦が一本渡る。幅約36 cm、弦まで高さ約35 cm。濃い茶色の平塗りで、初めは空。値で中にパン、果物などが入る。

- 使える所: JSON の台本
- 別名: かご、籠、バスケット、手かご、籐かご、わらかご、パンかご、果物かご、買い物かご、収穫かご、市場のかご、パン屋のかご、入れ物、容器、basket、wicker basket、bread basket
- 向く: パン屋がパンのかごを旅人に渡す場面、収穫した果物のかごを両手で運ぶ場面
- 向かない: かごの中身を一つ取り出して食べる場面（中身は取り出せない）。手に持って食べるパンは `props/flatbread`
- 置き方: 床に置き、持つ人と同じ立ち位置にする。`stages/mud-village` の `centre` と `centre-beside` で、渡す2人が入る
- 持ち方: 両手で抱えて運び、歩ける
- 撮り方: 床から拾うのは、人を上から前向きの全身で撮る。抱えて話す、渡すのは、ひざから上の寄りで顔と中身が入る
- 近い物: 水や洗濯物を入れる木の桶は `props/tub`

| 値 | 姿 |
| --- | --- |
| `holds` の `nothing` | 空 |
| `holds` の `bread` | 茶色の丸いパンが山になる |
| `holds` の `fruit` | 赤と黄緑の丸い実が山になる |
| `holds` の `pasta` | 青い帯で束ねた乾麺の束が、縁の上へ突き出る |
| `holds` の `carob` | 濃い茶色の細長いさやが底に入る。低い寄りでは見えにくい |
| `handle` の `none` | 弦が無い |
| `stuff` の `wicker`・`wicker-dark`・`straw` | 色だけ。茶、もっと濃い茶、灰色がかった薄い色 |

土の家の村で、パン屋がパンのかごを拾い、旅人に渡す台本。

```json
{ "format": 2, "title": "かごのパンを分ける", "seed": 1,
  "stages": {"v": {"name": "村", "like": "mud-village"}},
  "cast": [
    {"id": "woman", "name": "パン屋の女", "person": {"seed": 21, "sex": 0, "age": 35, "costume": "ancient.citizen"}},
    {"id": "man", "name": "旅人", "person": {"seed": 22, "sex": 1, "age": 40, "costume": "ancient.traveller"}}],
  "props": [{"id": "basket", "name": "パンのかご", "prop": "basket", "values": {"holds": "bread"}}],
  "scenes": [{ "id": "s1", "title": "かごのパンを分ける", "stage": "v", "time": "day", "seen": "as-film", "begins": {"at": {"woman": "centre", "man": "centre-beside", "basket": "centre"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "woman", "size": "whole", "height": "above", "from": "front"},
        {"id": "e2", "do": "pickUp", "who": "woman", "what": "basket"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "woman", "size": "knees"},
        {"id": "e4", "do": "say", "who": "woman", "text": "焼きたてのパンですよ。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "woman", "with": "man", "size": "knees"},
        {"id": "e6", "do": "give", "who": "woman", "what": "basket", "to": "man"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "man", "size": "knees"},
        {"id": "e8", "do": "say", "who": "man", "text": "こんなに。ありがとう。"}] }] }] }
```

- 果物にする: `values` の `holds` を `"fruit"` にし、パンの台詞とかごの名前を果物に直す
- 弦を無くす: `values` に `"handle": "none"` を足す

<!-- 確かめた版 2-b8de4d -->
