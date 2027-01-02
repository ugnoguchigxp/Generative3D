# 大きな桃（割れて中から赤ん坊が出る、桃太郎の桃）

先のとがった丸い桃で、縦の筋と付け根の緑の葉がある。直径は約40 cmで、人は両腕で抱える。左右二つに割れて、中の物が見える。平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 桃、大きい桃、巨大な桃、もも、桃の実、流れてくる桃、割れる桃、桃太郎の桃、果物、くだもの、peach、giant peach、Momotaro
- 向く: 昔話で川を桃が流れてくるのをおばあさんが見つける場面、家で桃が割れて赤ん坊が誕生する場面、重そうに両腕で抱えて運ぶ場面
- 向かない: ふつうの大きさの果物を食べる場面（かじるなら `props/apple`）。包丁を当てて割る場面（切っても形は変わらない）
- 置き方: 床や地面に置く。川に流すなら `stages/river-bank` の `upstream` に置く。部屋は机を無しにする
- 中身: 赤ん坊 `props/baby` は、初めに桃を置き場にする。開くまで見えず、割れた二つにまたがって寝る。空の中は、丸い筋のある浅いくぼみ
- 動き: 手で開ける、人のいる前でひとりでに開く、の二通り。ひとりでに開くと、その人は両手を伸ばしてから引っこめてのけぞる
- 撮り方: 人と桃の全身で、抱えるところまで入る。中身は胸までの寄りを桃に向けて真上近くから。胸までの寄りを桃に向けると、隣の人は脚だけになる
- 注意: 取り出した赤ん坊を抱く拍を胸までの寄りにすると、下が切れやすい。ひざまでの寄りにする
- 近い物: 中に入れて使う相手は `props/baby`

おばあさんの前で桃が割れ、赤ん坊を抱き上げる台本。このまま動く。

```json
{ "format": 2, "title": "桃の中から", "seed": 1,
  "stages": { "ie": { "name": "部屋", "like": "room", "values": { "table": "none", "style": "japanese" } } },
  "cast": [{ "id": "hana", "name": "おばあさん", "person": { "seed": 3, "sex": 0, "age": 64, "costume": "oldJapan.villager" } }],
  "props": [{ "id": "peach", "name": "大きな桃", "prop": "giant-peach" },
    { "id": "baby", "name": "赤ちゃん", "prop": "baby" }],
  "scenes": [
    { "id": "s1", "title": "桃の中から", "stage": "ie", "time": "day", "seen": "as-film",
      "begins": { "at": { "hana": "floor-middle", "peach": "floor-middle", "baby": "peach" } },
      "beats": [
        { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "hana", "with": "peach", "size": "whole" }, { "id": "e2", "do": "look", "who": "hana", "at": "peach" }, { "id": "e3", "do": "say", "who": "hana", "text": "なんて大きな桃だろう。" }] },
        { "id": "b2", "events": [{ "id": "e4", "do": "shot", "on": "hana", "with": "peach", "size": "whole" }, { "id": "e5", "do": "comeOpen", "what": "peach", "who": "hana" }] },
        { "id": "b3", "events": [{ "id": "e6", "do": "shot", "on": "peach", "height": "above", "size": "chest" }, { "id": "e7", "do": "wait", "long": "long" }] },
        { "id": "b4", "events": [{ "id": "e8", "do": "shot", "on": "hana", "with": "peach", "size": "whole" }, { "id": "e9", "do": "pickUp", "who": "hana", "what": "baby" }] },
        { "id": "b5", "events": [{ "id": "e10", "do": "shot", "on": "hana", "size": "knees" }, { "id": "e11", "do": "say", "who": "hana", "text": "元気な男の子だよ。" }] }] }] }
```

- 川に流す: 舞台を `river-bank`、桃を `upstream` にして `{ "do": "drift", "what": "peach", "along": "river-flow" }` を足す
- 運ぶ: `{ "do": "pickUp", "who": "hana", "what": "peach" }` の後に `walk` を次の拍で書く

<!-- 確かめた版 2-13f0ac -->
