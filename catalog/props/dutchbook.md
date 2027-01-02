# 閉じた蘭書（表紙に金の人の絵がある革の本）

茶色い革表紙の小さな本。表紙に金色の枠と「ANATOMIA」の字と立つ人の形があり、裏は無地で背に帯が三本ある。高さ約21 cm。江戸時代に杉田玄白たちが手にしたオランダ語の解剖書を描いた物で、表紙は簡略な絵。

- 使える所: JSON の台本
- 別名: 蘭書、洋書、オランダの本、解剖の本、解剖書、医学書、ターヘル・アナトミア、解体新書の原本、革表紙の本、古い洋書、小さな本、懐の本、Dutch book、anatomy book、leather book
- 向く: 江戸の医者が懐から本を出して相手に見せ、またしまう場面
- 向かない: 本を開いて中を読む場面（`props/bookpage`）
- 置き方: `stages/festival-square`（値 `town` を `machiya`）の `centre`。場面の初めは人の懐に入れておく
- 撮り方: 膝までの寄りで、顔と懐からの出し入れが入る。表紙の字と人の形は、本を狙った接写で読める
- 近い物: `props/thickvolume` は、厚くて大きな本

玄白が懐から蘭書を出して見せ、しまう台本。このまま動く。

```json
{ "format": 2, "title": "ふところから本を出す", "seed": 1,
  "stages": {"street": {"name": "町の通り", "like": "festival-square", "values": {"town": "machiya"}}},
  "cast": [{"id": "genpaku", "name": "玄白", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "oldJapan.townsman"}}],
  "props": [{"id": "it", "name": "蘭書", "prop": "dutchbook"}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "street", "time": "day", "seen": "as-film", "begins": {"at": {"genpaku": "centre", "it": "genpaku"}, "are": {"it": "kept"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "genpaku", "size": "knees"},
      {"id": "e2", "do": "use", "who": "genpaku", "what": "it", "how": "take-out"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "genpaku", "size": "knees"},
      {"id": "e4", "do": "say", "who": "genpaku", "text": "これが、オランダの本です。"}] },
    { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "it", "size": "close"},
      {"id": "e6", "do": "wait", "long": "long"}] },
    { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "genpaku", "size": "knees"},
      {"id": "e8", "do": "use", "who": "genpaku", "what": "it", "how": "put-away"}] } ] }] }
```

<!-- 確かめた版 1-034b75 -->
