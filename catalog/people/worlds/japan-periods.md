# 弥生・飛鳥・平安・鎌倉・室町の衣装と装飾品

弥生の祭衣には緑の勾玉が下がり、平安の女房の袖口には幾色もの布が重なる。陰陽師は高い立烏帽子、武士は折り畳んだ侍烏帽子や鍬形の兜で見分けられる。人物ごとの配色と模様は舞台向けの創作。

- 使える所: JSON の台本
- 別名: 日本史、古代日本、中世日本、時代劇、和装、宮廷、装束、清少納言、光源氏、平安貴族、男装、男性装束、直衣、束帯、表袴、指貫、立烏帽子、枕草子、源氏物語、陰陽師、安倍晴明、星見、北條政子、狩衣、十二単、直垂、甲冑、鎧兜、南北朝時代、Japanese costume、onmyoji、samurai、Heian、Kamakura、Muromachi
- 向く: 寺の縁側で白い狩衣の陰陽師が人を待つ場面。出陣前の武者が大鎧を着て控える場面
- 向かない: 遠景で軍勢の隊列を見せる場面には `props/ranks` を使う
- 置き方: `stages/temple-veranda` の `middle` に一人立たせる
- 配役: [人物台帳で顔と衣装を一緒に選ぶ](../../../scripts/people/README.md#日本の歴史衣装)。ほかの演者に着せるときは下表の値を `costume` に書く
- 撮り方: 縁側で烏帽子と足元を入れるには全身を低い位置から見上げる。胸と袖の星は同じ高さから膝まで寄ると見やすい。胸まで寄ると烏帽子の先が切れる
- 兜: 義経の鍬形の先まで見せるには低い位置から全身を撮る。膝まで寄ると先が切れる
- 近い物: 後漢末の将軍の翼飾りの兜には `people/worlds/three-kingdoms` を使う

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `japanPeriods.yayoi` | 弥生の村人 | 貫頭衣、弥生人、Yayoi | 短い袖に膝下の丈で、腰に布を結び、足は裸足 |
| `japanPeriods.yayoiWrap` | 弥生の横幅衣と鉢巻き | 横幅衣、よこはばい、布巻き | 斜めにかかる布と白い鉢巻き、膝丈の裾 |
| `japanPeriods.yayoiRitual` | 弥生の祭祀者 | 祭衣、勾玉、管玉、巫女 | 鉢巻きと袖付きの長衣、胸に緑の勾玉と白い玉の連なり |
| `japanPeriods.asukaCourt` | 飛鳥の朝廷の官人 | 飛鳥時代、官服、冠位 | 丸い襟の長い袍に結び帯、黒い冠の上に二つの輪 |
| `japanPeriods.heianNoble` | 平安の公卿・束帯 | 公家、貴族、冠、石帯、表袴 | 冠に横に伸びる細い棒、腰に白い飾りの帯、裾の広い白い表袴 |
| `japanPeriods.heianNoshi` | 平安貴族の直衣 | 公達、男装、のうし、烏帽子直衣、指貫 | 立烏帽子に丸文を散らした広袖の直衣。色の違う下の衣が裾からのぞく |
| `japanPeriods.heianKariginu` | 平安貴族の狩衣 | 公家、男装、かりぎぬ、外出着 | 黒い立烏帽子、袖口と腰に紐のある短い上衣、裾を絞った袴 |
| `japanPeriods.heianLady` | 平安の女房・十二単 | 女官、唐衣裳、十二単衣 | 長い髪を垂らし、前の縁、袖口、裾に赤や緑の色を重ねる |
| `japanPeriods.onmyoji` | 平安の陰陽師 | 陰陽寮、狩衣、立烏帽子、指貫 | 高い黒い烏帽子と広い袖、裾を絞った袴と黒い沓 |
| `japanPeriods.kamakuraWarrior` | 鎌倉武士の直垂 | 御家人、侍烏帽子、ひたたれ | 畳んだ黒い烏帽子に胸紐、上衣と袴を同じ色でそろえる |
| `japanPeriods.kamakuraLady` | 鎌倉の武家の女性 | 武家の妻、袿、小袖 | 細い帯の小袖に、前を開けた長い袿を羽織る |
| `japanPeriods.muromachiWarrior` | 室町武士の素襖 | 素襖、すおう、守護大名 | 胸紐と左右の丸い紋、裾にひだのある袴 |
| `japanPeriods.muromachiTown` | 室町の町の人・小袖 | 町人、室町時代、小袖、細帯 | 襟を打ち合わせた小袖に細い帯を締める |
| `japanPeriods.shotoku` | 飛鳥の聖徳太子 | 厩戸皇子、厩戸王、聖徳太子 | 紫の長い袍と金色の帯、上に二つの輪のある冠 |
| `japanPeriods.murasaki` | 平安の紫式部・十二単 | 源氏物語、女房装束、唐衣、裳 | 赤い袿に紫の唐衣、袖と襟は多色の重ねで、後ろは白い裳 |
| `japanPeriods.murasakiUchiki` | 紫式部・袿姿 | 紫式部、うちき、平安装束 | くすんだ紅色の袿に細い帯、袖口と裾に重ねの色 |
| `japanPeriods.shonagon` | 平安の清少納言・十二単 | 枕草子、定子の女房、Sei Shonagon | 朱の袿の上に深緑の唐衣、金色の帯、背には白い裳 |
| `japanPeriods.shonagonUchiki` | 清少納言・袿姿 | 清少納言、うちき、山吹色 | 長い黒髪を下ろし、山吹色の袿に茶の細帯を締める |
| `japanPeriods.genji` | 光源氏・白い直衣 | 源氏物語、光る君、光の君、Hikaru Genji | 黒い立烏帽子と紫の指貫。白い直衣に蝶の丸文、裾と袖口に紅色の縁 |
| `japanPeriods.genjiSokutai` | 光源氏・束帯 | 源氏の君、光源氏、宮中の正装 | 後ろに纓の垂れる冠、黒紫の袍に石帯と白い表袴 |
| `japanPeriods.genjiKariginu` | 光源氏・狩衣 | 光源氏、貴公子、外出の装い | 薄緑の狩衣に濃緑の紐、紺の指貫と立烏帽子 |
| `japanPeriods.seimei` | 安倍晴明・陰陽師の狩衣 | 晴明桔梗、五芒星、北斗七星、浅沓 | 黒い立烏帽子に白い狩衣、胸と袖に紫の星、指貫は濃い紫 |
| `japanPeriods.seimeiNight` | 安倍晴明・夜の観星 | 安倍晴明、陰陽道、星見、天文 | 紺の狩衣に金色の五芒星と星の列、袖口と帯も金色 |
| `japanPeriods.yoritomo` | 源頼朝・束帯 | 鎌倉殿、源氏、将軍 | 黒い冠と黒い袍に石帯、白い指貫 |
| `japanPeriods.yoshitsune` | 源義経・直垂 | 九郎判官、牛若丸、源氏 | 侍烏帽子に赤い直垂と袴、胸に白い紐 |
| `japanPeriods.masako` | 北条政子・尼将軍 | 北條政子、尼御台、尼将軍 | 白い尼頭巾が首元を覆い、薄い灰色の袿から紫の小袖が見える |
| `japanPeriods.masakoUchiki` | 北条政子・袿姿 | 北條政子、御台所、出家前 | 赤い小袖に紫の袿を羽織り、髪を下ろす |
| `japanPeriods.takauji` | 足利尊氏・直垂 | 足利高氏、室町幕府、征夷大将軍 | 青緑の直垂と袴に金色の胸紐と侍烏帽子 |
| `japanPeriods.yorishige` | 諏訪頼重・神職の浄衣 | 諏訪氏、神官、信濃、中先代の乱 | 黒い立烏帽子に白い狩衣と淡い指貫、赤茶の結び帯 |
| `japanPeriods.tadayoshi` | 足利直義・直垂 | 足利尊氏の弟、南北朝、観応の擾乱 | 藤色の直垂と袴、白い胸紐に侍烏帽子 |
| `japanPeriods.moronao` | 高師直・直垂 | こうのもろなお、執事、南北朝 | 赤茶の直垂と袴に金色の胸紐 |
| `japanPeriods.yoritomoBattle` | 源頼朝・大鎧 | 源頼朝、源氏の武者、鎧兜 | 濃紺の大鎧に赤い威、金色の鍬形と濃い脚絆 |
| `japanPeriods.yoshitsuneBattle` | 源義経・大鎧 | 源義経、源平合戦、赤い大鎧 | 赤褐色の大鎧に金色の威、大きな鍬形の兜と赤い脚絆 |
| `japanPeriods.takaujiBattle` | 足利尊氏・大鎧 | 足利尊氏、室町幕府、甲冑 | 紺の大鎧に青緑の威、肩に大袖、兜に金色の鍬形 |
| `japanPeriods.yorishigeBattle` | 諏訪頼重・胴丸 | 諏訪頼重、信濃の武士、鎌倉末期 | 焦げ茶の胴丸に淡い金色の威、茶の脚絆 |
| `japanPeriods.tadayoshiBattle` | 足利直義・胴丸 | 足利直義、南北朝の武将、胴丸 | 黒紫の胴丸に薄紫の威、黒い脚絆 |
| `japanPeriods.moronaoBattle` | 高師直・胴丸 | 高師直、足利家の執事、南北朝の武者 | 黒褐色の胴丸に朱色の威、金色の鍬形と焦げ茶の脚絆 |

縁側で待つ陰陽師の狩衣を全身と胸元で見せる台本。このまま動く。

```json
{"format":2,"title":"陰陽師の装束","seed":1,"cast":[{"id":"actor","name":"陰陽師","person":{"seed":11,"age":46,"sex":1,"costume":"japanPeriods.seimei"}}],"props":[],"scenes":[{"id":"s1","title":"縁側で待つ","stage":"temple-veranda","time":"day","seen":"as-film","begins":{"at":{"actor":"middle"}},"beats":[{"id":"s1b0","events":[{"id":"s1b0e0","do":"shot","on":"actor","size":"whole","height":"low"},{"id":"s1b0e1","do":"wait","long":"long"}]},{"id":"s1b1","events":[{"id":"s1b1e0","do":"shot","on":"actor","size":"knees","height":"low"},{"id":"s1b1e1","do":"wait","long":"long"}]}]}]}
```

<!-- 確かめた版 41c596 -->
