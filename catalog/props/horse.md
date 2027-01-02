# 馬（12品種と毛色を選べる、生きている馬）

首とたてがみ、尾を持つ一頭の馬で、初めは栗色の体に黒いたてがみと脚の鹿毛。大人の背より高く、体長は約3.3 m。歩く、走る、足で地面をたたく、手から食べる。平らな陰影の絵柄。

- 使える所: JSON の台本
- 別名: うま、ウマ、乗用馬、競走馬、荷馬、子馬、仔馬、ポニー、賢いハンス、animal、動物、家畜、牧場、馬小屋、農耕馬、走る馬、白馬、黒馬、ぶち馬、horse、pony、foal
- 向く: 飼い主の問いに足で数を打って答える場面、手からにんじんを食べさせる場面、厩から広場へ馬が歩いてくる場面
- 向かない: 人が乗る、引き綱で引く、車を引く場面（どれもできない）。荷を積んだろばは `props/packdonkey`
- 置き方: `stages/apartment-court` や `stages/canvas-tent` の中ほどのような広い立ち位置。歩く道が無い行き先は使えない
- 動き: 歩く、速足、駆け足（広場や通りを走りぬける）、回数を決めて足でたたく、手から食べる、うなずく、首を振る、草を食む、後ろ足で立つ、いななく。たたく間、問いを出した人の合図も付けられる
- 撮り方: 全身で体ごと入る。胸までの寄りは首と胸、接写は顔。足で打つ所は地面近くから見上げる。後ろ足で立つと全身では頭が上に切れるので、引きで撮る
- 注意: 人を馬の手前に立たせると胴が隠れる。食べさせるには、食べる物を持つ人が要る
- 近い物: 輪を回る三頭は `props/horsering`、馬の隊列は `props/ranks`

| `breed` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `warmblood`（初め） | 乗用馬 | ウォームブラッド、乗馬の馬、warmblood | ふつうの体格の、乗るための馬。体の高さ約2.0 m |
| `thoroughbred` | サラブレッド | 競走馬、競馬の馬、thoroughbred | 脚の長い、引き締まった馬。体の高さ約2.0 m |
| `arab` | アラブ馬 | アラブ種、アラビアの馬、Arabian horse | 鼻筋のくぼんだ、小ぶりな馬。体の高さ約1.9〜2.0 m |
| `trotter` | オルロフ・トロッター | 速歩馬、ロシアの馬、trotter | 首を高く構えた馬。体の高さ約2.0 m |
| `andalusian` | アンダルシア馬 | アンダルシアン、スペインの馬、Andalusian | 首の太い、たてがみの豊かな馬。体の高さ約1.9〜2.0 m |
| `quarter` | クォーターホース | カウボーイの馬、アメリカの馬、quarter horse | 尻の丸い、筋肉質の馬。体の高さ約1.9〜2.0 m |
| `draft` | 重種の馬 | ばん馬、荷馬、輓馬、シャイヤー、農耕馬、draft horse | 骨が太く、足首に長い毛のある大きな馬。体の高さ約2.2 m |
| `friesian` | フリージアン | 黒い馬、フリーシアン、Friesian | 足首に毛があり、たてがみの長い馬。体の高さ約2.0 m。黒くするには `coat` も選ぶ |
| `icelandic` | アイスランド馬 | アイスランドの馬、ポニー、北欧の馬、Icelandic horse | たてがみの厚い、小柄な馬。体の高さ約1.7 m |
| `kiso` | 木曽馬 | 日本の馬、在来馬、武士の馬、侍の馬 | 脚の短い、小柄な日本の馬。体の高さ約1.7 m |
| `przewalski` | モウコノウマ | 蒙古野馬、プシバルスキーウマ、野生の馬、プルジェワリスキー | たてがみの立った、小柄な野生の馬。体の高さ約1.7 m |
| `shetland` | シェトランドポニー | ポニー、小さい馬、Shetland pony | 子どもの背ほどの、毛の厚い小さな馬。体の高さ約1.3 m |

毛色 `coat` は鹿毛・黒鹿毛・青毛・栗毛・栃栗毛・月毛・河原毛・薄墨毛・芦毛・連銭芦毛・白毛・粕毛・ぶち・豹紋。`breed` を変えても毛色は鹿毛のまま。
`age` は3歳未満が脚の長い子馬、30歳は顔が白っぽい。`tack` は無し・頭絡・手綱付き・腹帯・目隠し付き・鞍。
`mane` はたてがみの長さや編み方、`star` は顔の白い模様、`leather` は馬具の革の色だけを変える。

飼い主が足し算を問い、馬が足で打って答える台本。このまま動く。

```json
{ "format": 2, "title": "馬が数える", "seed": 1,
  "cast": [{ "id": "karl", "name": "飼い主", "person": { "seed": 11, "sex": 1, "age": 66, "costume": "gaslight.gentleman" } }],
  "props": [{ "id": "hans", "name": "ハンス", "prop": "horse", "values": { "breed": "trotter", "coat": "black", "star": "star", "tack": "halter" } },
    { "id": "carrot", "name": "にんじん", "prop": "carrot" }],
  "scenes": [
    { "id": "s1", "title": "馬が数える", "stage": "apartment-court", "time": "day", "seen": "as-film",
      "begins": { "at": { "karl": "by-the-horse", "hans": "ring", "carrot": "karl" }, "faces": { "karl": "hans" } },
      "beats": [
        { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "hans", "with": "karl", "size": "whole" }, { "id": "e2", "do": "look", "who": "karl", "at": "hans" }, { "id": "e3", "do": "say", "who": "karl", "text": "ハンス、二たす三は、いくつだ。" }] },
        { "id": "b2", "events": [{ "id": "e4", "do": "shot", "on": "hans", "how": "low" }, { "id": "e5", "do": "act", "what": "hans", "how": "tap", "times": 5, "asks": "karl" }] },
        { "id": "b3", "events": [{ "id": "e6", "do": "shot", "on": "hans", "with": "karl", "size": "chest", "from": "front" }, { "id": "e7", "do": "act", "what": "hans", "how": "eat", "at": "karl" }] },
        { "id": "b4", "events": [{ "id": "e8", "do": "shot", "on": "hans", "with": "karl", "size": "whole" }, { "id": "e9", "do": "say", "who": "karl", "text": "よくできた。" }] }] }] }
```

- 毛色を変える: `values` の `coat` を `pinto`（白の大きなぶち）などにする
- 鞍を付ける: `values` の `tack` を `saddle` にする（人は乗れない）
- 子馬にする: `values` に `"age": 0.1` を足す。食べさせる人は、口が手に届くまでしゃがむ

<!-- 確かめた版 2-75e7c4 -->
