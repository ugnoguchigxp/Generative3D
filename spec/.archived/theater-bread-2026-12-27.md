# 空気からパンを作る

ハーバーとボッシュ、1905〜1913年　｜　2026-12-27

2026-12-28　利用者の希望で「八十時間で、破れる筒」から「空気からパンを作る」に改題。企画時の題は「空気からパンを作った人類」。

**伝えたいこと**　止められない物は、力ずくで止めるより、通る道を作ればよい。空気の窒素を肥料に変える工場は、水素を止めずに逃がす筒でできた。その力をパンに向けるか、火薬に向けるかを決めるのは、人。

**完成**　第10稿。台本12場面、Blender の小道具24点、共通の帆船、顔のある役者8役（[配役](../../works/bread/cast.json)）、[収録済みの79行](../.archived/theater-script-corrections-2026-12-28.md)とBGM14曲を使った本編（646.5秒、毎秒24コマ）。初見の評価5回、言葉だけの読み1回、史料照合7回、改稿まで済んだ。2026-12-31に[効果音4か所](../../works/bread/effects.json)を合わせた。

`bun scripts/bread/mix.ts` で音を合わせ、`bun run film page works/bread/main.json` で共通プレーヤーの `#film/bread` を更新する。

題・12場面・終幕の[曲の切り替え](../../works/bread/music.json)は、語りと同じ時刻表に従う。[作曲と書き出し](../../scripts/film/bread/music.ts)は `bun scripts/film/bread/music.ts <csound-studio> [曲名…]`。筒が破れる前と、三つの問いの後に休みを入れた。題の短調の旋律が出典の字幕で長調に変わる。

[シリーズの企画](theater-tales-taneakashi-2026-12-27.md)　・　[台本](../../works/bread/script.json)　・　[本編の原本](../../works/bread/main.json)　・　[小道具](#小道具)　・　[評価と改稿](#評価と改稿)

## 場面

| 場面 | 題名 | 前の何を受けるか → 次へ渡す物 | 見せ場 |
| --- | --- | --- | --- |
| 1 | 一本の筒 | 熱と力をかけ続けた、厚い鋼の筒 → 80時間で破れた。どうして？ 何のための筒？ | 始めの13秒で、筒が赤く熱くなり、破れる。皿の食べ物が、一つずつ消える |
| 2 | 窒素だらけの畑 | 材料は空気 → 麦は窒素にかこまれているのに、使えない | 引いても離れない模型、横を通りすぎる粒 |
| 3 | 砂漠から来た窒素 | 使える窒素は、どこから → 掘れる量に限り。空気から作れないか | 荷車を見送る農家の人、減っていく石の山とやせる麦、講演台のハーバー |
| 4 | ぽたり | 作れないか → 小さな装置で、できた | あきらめる顔、最初のしずく、顔を見合わせる二人 |
| 5 | 八十時間 | それを工場の大きさに → はじめの筒。もう一本も、80時間で破れた | 「できると思う」の顔、離れた部屋の筒、裂けた二本を見くらべる顔 |
| 6 | 犯人は、どっちだ | なぜ破れた → 疑われた窒素ではなく、水素 | 予想の間、けんび鏡で消えた黒いもよう |
| 7 | 水素は、止められない | 水素は何をした → 止められない。どうする？ | 壁の断面で、しみこむ水素とひび。裂けた筒の前で考えこむボッシュ |
| 8 | 仕事を、二つに分ける | 止められないなら → 厚い筒に穴を開けた。なぜ？ | 壁を見上げるボッシュ、一枚の壁が二つに分かれる、二つの鉄を見くらべる丸い絵、ドリル |
| 9 | 逃がす道 | 穴のわけ → 工場へ | 穴の無い壁と、穴のある壁を、左右に並べる。残っていた黒いもよう、ほどける顔、ならんでいく穴の開いた筒 |
| 10 | 金色の印を、追いかけよう | 工場が動いた → パンの中へ | 印を付けた窒素の粒が、筒・畑・根・穂・パンへ |
| 11 | パンだけでは、なかった | 同じアンモニアの、ほかの行き先 → 進歩は止められない、というボッシュの言葉 | 十人の食卓、海で止まった硝石の船、ハーバーの背中、暗い地面の小さな灯、原稿を見る年を取ったボッシュ |
| 12 | 道を、決めるのは | 止められないなら、逃がす道を作った → どこへ向かう道を作るのか | 分かれ目へ下りるアンモニアの粒と、手前の後ろ姿の二人。はじめの麦畑、夕日の台所のパン |

始めの5秒は題。最後の語りを麦畑で結び、夕日の食卓に、カール・ボッシュと叔父のロバート・ボッシュの関係を約9秒間、字幕で出す。[出典の字幕](../.archived/theater-source-caption-2026-12-27.md)に切り替えて10秒静止し、2秒で暗転する。予想の間は、6-4・7-5・8-7 の三つ。

## 史料と台本の対応

| 史料 | 使った所 |
| --- | --- |
| [BASF のカール・ボッシュ伝](https://www.basf.com/global/en/who-we-are/history/Carl-Bosch)・[ボッシュの歴史](https://corporate.bosch.co.jp/our-company/our-history/)・[日本での沿革](https://corporate.bosch.co.jp/our-company/our-history/bosch-group-in-japan-history/) | 12-4。電動工具で知られるボッシュ社の創業者ロバート・ボッシュは、カールの叔父。 |
| [ボッシュのノーベル講演、1932年](https://www.nobelprize.org/uploads/2018/06/bosch-lecture.pdf)（一次資料） | 1、5〜9。離れたコンクリートの部屋、筒の寸法（図3）、80時間、疑われた窒素、けんび鏡、閉じこめられた気体、別の金属の内張り、二つの仕事を分ける考え、すきまと穴、もろくなった内筒を厚い筒がささえること、穴からもれる水素がごく少ないこと、1911年の筒、外からの熱で続いた破れ。朗読は7-3・8-2・9-6 |
| [ハーバーのノーベル講演、1920年](https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf)（一次資料） | 3-4〜3-6、4-3〜4-6、10-5。硝石の先行き、1905年の中断、1908年の再開、力と温度、手助けをする金属（ウランとオスミウム）、アンモニアの窒素が土の中で形を変えること。朗読は3-6と4-4 |
| [BASF「Fertilizer out of thin air」](https://www.basf.com/ie/en/media/science-around-us/fertilizer-out-of-thin-air)・[BASF のボッシュ伝](https://www.basf.com/global/en/who-we-are/history/Carl-Bosch.html) | 1-6・3-4（人がふえ、食べ物が足りなくなる心配）、5-2（「できると思う」と伝えられていること）、8-3（炭素の少ない、やわらかい鉄）、10-1、11-3・11-4（1914年、硝石が足りなくなったことと、約束）、11-7〜11-9（1932年の演説の原稿） |
| [Science History Institute のハーバー伝](https://www.sciencehistory.org/education/scientific-biographies/fritz-haber/)・[RSC Education の解説](https://edu.rsc.org/feature/who-really-discovered-the-haber-process/2020277.article) | 4-5・4-7（ル・ロシニョール、BASF から来た人たち）、11-3（船の道がふさがれ、硝石が届かなくなったこと）、11-5（塩素などの毒ガスを武器にする仕事の先頭に立ったこと） |
| [名古屋大学の教材](https://ocw.nagoya-u.jp/files/56/bread.pdf)・[農林水産省の資料](https://www.maff.go.jp/j/syouan/keikaku/soukatu/attach/pdf/mugi_kanren-103.pdf)・[京都大学の講義](https://www.kyoto-u.ac.jp/kurenai/202011/gakumon/index.html) | 2-7、10-6・10-8。たんぱく質が気体を包むこと、麦粒の中の場所、窒素の使われ方 |
| [Our World in Data](https://ourworldindata.org/how-many-people-does-synthetic-fertilizer-feed) | 11-1。およそ半分は計算で出した見積もりなので、「と見積もられています」と言う |

朗読は、二つの講演と、1932年の演説の原稿だけを、意味を変えずに短く訳した。原稿の「失敗していた方が、よかったのではないか」は、本人が「結局は、むだな問いだ」と続けた所まで読む。ほかに出てくる本人の言葉は、「できると思う」だけで、「と伝えられています」と断る。

第5稿まで使った、新潟県の小麦の追肥の研究（二枚の食パンの高さの比）は、二枚を比べる場面と一緒に外した。

**入れなかった事実**　オッパウの工場では、1921年に、肥料の置き場で大きな爆発があり、500人を超える人が亡くなった。筒が破れた話とは原因も場所も別で、一言だけ添えると、筒のせいだと受け取られる。軽く触れて済む出来事でもないので、本編では語らない。

**絵のために決めたこと**　部屋、机、台所、服、立つ位置、身ぶり、表情。ハーバーとボッシュの顔は、当時の写真（ハーバーは1905〜1906年と1919年に出版された物、ボッシュは二枚。Wikimedia Commons）を見て作った似顔絵で、写真はリポジトリに入れていない。ル・ロシニョール、1909年に見に来た二人、農家の人は、姿を決めて作った。見に来た人の名は出さない。毒ガスの場面のハーバーは、背中だけ。ボッシュの困った顔、肩を落とす姿、ほどける顔は、「困ってしまいました」「単純でした」などの講演の言葉から起こした芝居で、その時の様子の記録ではない。石の山と麦が減る絵は「たとえの絵」と札で断る。5-1の「工場の大きさ」の大きな筒は、影のように見せる図。5-6の、だれもいない部屋で破れる絵と、あとから来て見くらべるボッシュも図。5-5の10時間と50時間、白い光と煙は、80時間までの長さを見せる図。粒の大きさと数、窒素＝青、水素＝白、炭素＝黒、酸素＝赤茶の色分け、金色の印は説明のための物で、金色の印だけは語りでも断る。7〜9の断面は、すきまを実物より深くした。9-1の穴の無い方は、「もし」「はず」と語る例え。筒の外の姿と穴の数は、講演の説明から起こした模型。1911年の筒を離れた部屋に置いた絵と、けんび鏡をのぞくボッシュは、9-5の意味を見せる図で、その時の記録ではない。10-1の工場の形と柱の数も模型。10-5の細菌と粒の付けかえ、10-7の粉の山とオーブンは、順番を見せるために短くした。11-3の海と船は、硝石が届かなくなったことを見せる図。11-6の灯は、うばわれた命を表すための絵で、実際の場所や人数ではない。

## 小道具

3場面でチリ硝石を運ぶ船と11場面で航路をふさがれる船は、[船の舞台](../../docs/ships.md)と同じ三本マストのバーク（標準仕様、満帆）。[作品の舞台](../../works/bread/stage.json)で一隻を組み、両方の場面で使う。

[Blender の作図](../../scripts/bread/build.py)・[書き出しと検査](../../scripts/bread/make.ts)（`bun scripts/bread/make.ts [名前…]`）。食べ物と飲み物のモデル46点は各40,000バイト、ほかの小道具は各20,000バイトが上限。GLB は meshopt で圧縮し、容量内に収まる食品には Blender の法線も入れる。法線を省いた模型は、舞台で面の角度から法線を求める。人物は共通の人の仕組みで出す。[役を立たせる所](../../works/bread/people.json)

米粒は盛り付け面の位置と法線を受け取り、粒の大きさと向きを変えて並べる。麺は指定したコースに沿って、太さと断面を指定して作る。白ご飯、カレー、握り寿司で、盛り付け面を変えて同じ米粒を使う。ラーメンとスパゲッティは、麺のコースと太さを変え、同じ作り方で形にする。[米粒と麺の作図](../../scripts/food/shapes.py)

本編の36秒（864コマ目）と525秒（12,600コマ目）を、改良前後で同じ画角・1920×1080で描画した。36秒では丸パンの切れ目、ご飯の粒、フライドチキンとサラダを確認した。525秒ではラーメンの麺・具と焼き魚の焼き目も確認した。

とうもろこしは、形を作った芯に12列の粒を並べ、皮を根元に残した。改良直前と同じ36秒のコマで、粒の列と皮が見えることを確認し、525秒の食卓にも同じ模型を置いた。

帆船を共通化した時点の内訳（食卓の模型を差し替える前）。

| 模型 | 場面 | GLB（バイト） | Blender原本 |
| --- | --- | ---: | --- |
| [食パン](../../works/bread/toast.glb) | 1・10・12 | 13,652 | [toast.blend](../../scripts/bread/toast.blend) |
| [皿](../../works/bread/foods.glb) | 1・11・12 | 3,024 | [foods.blend](../../scripts/bread/foods.blend) |
| [卵・平たいパン・ジャガイモ](../../works/bread/meals.glb) | 11・12 | 8,936 | [meals.blend](../../scripts/bread/meals.blend) |
| [とうもろこし](../../works/bread/corn.glb) | 1・11 | 36,068 | [corn.blend](../../scripts/bread/corn.blend) |
| [丸パン](../../works/bread/loaf.glb) | 1・10・11 | 21,640 | [loaf.blend](../../scripts/bread/loaf.blend) |
| [白ご飯](../../works/bread/rice.glb) | 1・11 | 35,196 | [rice.blend](../../scripts/bread/rice.blend) |
| [ラーメン](../../works/bread/ramen.glb) | 27,516 | 27,528 | [ramen.blend](../../scripts/bread/ramen.blend) |
| [フライドチキン](../../works/bread/fried-chicken.glb) | 1・11 | 29,656 | [fried-chicken.blend](../../scripts/bread/fried-chicken.blend) |
| [サラダ](../../works/bread/salad.glb) | 1・11・12 | 38,392 | [salad.blend](../../scripts/bread/salad.blend) |
| [焼き魚](../../works/bread/grilled-fish.glb) | 39,356 | 39,376 | [grilled-fish.blend](../../scripts/bread/grilled-fish.blend) |
| [小麦](../../works/bread/wheat.glb) | 1〜3・10・12 | 14,792 | [wheat.blend](../../scripts/bread/wheat.blend) |
| [麦粒の断面](../../works/bread/grain.glb) | 2・10 | 14,068 | [grain.blend](../../scripts/bread/grain.blend) |
| [土と根](../../works/bread/soil.glb) | 2・3・10 | 17,328 | [soil.blend](../../scripts/bread/soil.blend) |
| [雷雲と豆の根](../../works/bread/thunder.glb) | 11,140 | 11,140 | [thunder.blend](../../scripts/bread/thunder.blend) |
| [麦の荷車](../../works/bread/cart.glb) | 16,652 | 16,652 | [cart.blend](../../scripts/bread/cart.blend) |
| [硝石の山と袋](../../works/bread/saltpeter.glb) | 14,516 | 14,516 | [saltpeter.blend](../../scripts/bread/saltpeter.blend) |
| [実験の装置と机](../../works/bread/bench.glb) | 4・5 | 19,556 | [bench.blend](../../scripts/bread/bench.blend) |
| [最初の筒（無事な姿と裂けた姿）](../../works/bread/contact.glb) | 1・5〜7 | 13,652 | [contact.blend](../../scripts/bread/contact.blend) |
| [コンクリートの部屋](../../works/bread/bunker.glb) | 1・5・9 | 11,604 | [bunker.blend](../../scripts/bread/bunker.blend) |
| [けんび鏡](../../works/bread/microscope.glb) | 6・9 | 8,268 | [microscope.blend](../../scripts/bread/microscope.blend) |
| [二重の筒](../../works/bread/twowall.glb) | 8・9・12 | 19,828 | [twowall.blend](../../scripts/bread/twowall.blend) |
| [オッパウの工場](../../works/bread/factory.glb) | 14,176 | 14,176 | [factory.blend](../../scripts/bread/factory.blend) |
| [肥料の袋](../../works/bread/sack.glb) | 1・2・10・11 | 9,100 | [sack.blend](../../scripts/bread/sack.blend) |
| [木箱とガスの筒](../../works/bread/crate.glb) | 11・12 | 8,132 | [crate.blend](../../scripts/bread/crate.blend) |
| [旧稿の帆船](../../works/bread/ship.glb) | 使っていない | 9,560 | [ship.blend](../../scripts/bread/ship.blend) |
| [オスミウムの小びんと、代わりの粒](../../works/bread/osmium.glb) | 使っていない | 10,376 | [osmium.blend](../../scripts/bread/osmium.blend) |
| [畑と川](../../works/bread/river.glb) | 使っていない | 11,508 | [river.blend](../../scripts/bread/river.blend) |
| [ハーバー、ル・ロシニョール、ボッシュ（顔の無い人形）](../../works/bread/chemists.glb) | 使っていない | 18,748 | [chemists.blend](../../scripts/bread/chemists.blend) |
| [ボッシュの二つの姿（顔の無い人形）](../../works/bread/bosch.glb) | 使っていない | 11,840 | [bosch.blend](../../scripts/bread/bosch.blend) |
| [農家の人（顔の無い人形）](../../works/bread/farmer.glb) | 使っていない | 8,768 | [farmer.blend](../../scripts/bread/farmer.blend) |
| **計（本編で使う24点）** | | **446,248** | |

使っていない6点は、ほかの話で使えるように残し、再生ページには埋め込まない。

別の場面でも使える食べ物と飲み物39点を作った。GLB と Blender 原本はそれぞれ1品ずつ読み込める。

| 模型 | GLB（バイト） | Blender原本 |
| --- | ---: | --- |
| [ハンバーガー](../../works/bread/burger.glb) | 25,728 | [burger.blend](../../scripts/bread/burger.blend) |
| [ホットドッグ](../../works/bread/hotdog.glb) | 14,492 | [hotdog.blend](../../scripts/bread/hotdog.blend) |
| [ピザ](../../works/bread/pizza.glb) | 34,100 | [pizza.blend](../../scripts/bread/pizza.blend) |
| [クラッカー](../../works/bread/crackers.glb) | 32,144 | [crackers.blend](../../scripts/bread/crackers.blend) |
| [ビスケット](../../works/bread/biscuits.glb) | 35,700 | [biscuits.blend](../../scripts/bread/biscuits.blend) |
| [クッキー](../../works/bread/cookies.glb) | 32,764 | [cookies.blend](../../scripts/bread/cookies.blend) |
| [ケーキ](../../works/bread/cake.glb) | 27,440 | [cake.blend](../../scripts/bread/cake.blend) |
| [シュークリーム](../../works/bread/cream-puff.glb) | 19,592 | [cream-puff.blend](../../scripts/bread/cream-puff.blend) |
| [サンドイッチ](../../works/bread/sandwich.glb) | 29,164 | [sandwich.blend](../../scripts/bread/sandwich.blend) |
| [カレー](../../works/bread/curry.glb) | 25,772 | [curry.blend](../../scripts/bread/curry.blend) |
| [ナン](../../works/bread/naan.glb) | 16,424 | [naan.blend](../../scripts/bread/naan.blend) |
| [フランスパン](../../works/bread/baguette.glb) | 23,404 | [baguette.blend](../../scripts/bread/baguette.blend) |
| [ケバブ](../../works/bread/kebab.glb) | 39,460 | [kebab.blend](../../scripts/bread/kebab.blend) |
| [タコス](../../works/bread/tacos.glb) | 39,328 | [tacos.blend](../../scripts/bread/tacos.blend) |
| [ワインボトル](../../works/bread/wine-bottle.glb) | 27,440 | [wine-bottle.blend](../../scripts/bread/wine-bottle.blend) |
| [ワイングラス](../../works/bread/wine-glass.glb) | 20,260 | [wine-glass.blend](../../scripts/bread/wine-glass.blend) |
| [ビールジョッキ](../../works/bread/beer-mug.glb) | 24,124 | [beer-mug.blend](../../scripts/bread/beer-mug.blend) |
| [お茶](../../works/bread/tea.glb) | 18,316 | [tea.blend](../../scripts/bread/tea.blend) |
| [団子](../../works/bread/dango.glb) | 31,316 | [dango.blend](../../scripts/bread/dango.blend) |
| [ステーキ](../../works/bread/steak.glb) | 21,776 | [steak.blend](../../scripts/bread/steak.blend) |
| [ラムチョップ](../../works/bread/lamb-chop.glb) | 18,588 | [lamb-chop.blend](../../scripts/bread/lamb-chop.blend) |
| [ベークドポテト](../../works/bread/baked-potato.glb) | 34,520 | [baked-potato.blend](../../scripts/bread/baked-potato.blend) |
| [フライドポテト](../../works/bread/fries.glb) | 20,324 | [fries.blend](../../scripts/bread/fries.blend) |
| [ポテトチップス](../../works/bread/chips.glb) | 30,500 | [chips.blend](../../scripts/bread/chips.blend) |
| [コーラ](../../works/bread/cola.glb) | 25,604 | [cola.blend](../../scripts/bread/cola.blend) |
| [ショットグラス](../../works/bread/shot-glass.glb) | 7,488 | [shot-glass.blend](../../scripts/bread/shot-glass.blend) |
| [コーヒーサーバー](../../works/bread/coffee-server.glb) | 30,804 | [coffee-server.blend](../../scripts/bread/coffee-server.blend) |
| [豆スープ](../../works/bread/bean-soup.glb) | 38,336 | [bean-soup.blend](../../scripts/bread/bean-soup.blend) |
| [ブロッコリー](../../works/bread/broccoli.glb) | 39,408 | [broccoli.blend](../../scripts/bread/broccoli.blend) |
| [アスパラガス](../../works/bread/asparagus.glb) | 18,160 | [asparagus.blend](../../scripts/bread/asparagus.blend) |
| [キャベツ](../../works/bread/cabbage.glb) | 38,796 | [cabbage.blend](../../scripts/bread/cabbage.blend) |
| [レタス](../../works/bread/lettuce.glb) | 33,148 | [lettuce.blend](../../scripts/bread/lettuce.blend) |
| [寿司](../../works/bread/sushi.glb) | 39,004 | [sushi.blend](../../scripts/bread/sushi.blend) |
| [スパゲッティ](../../works/bread/spaghetti.glb) | 35,416 | [spaghetti.blend](../../scripts/bread/spaghetti.blend) |
| [切り分けたチーズ](../../works/bread/cheese.glb) | 6,088 | [cheese.blend](../../scripts/bread/cheese.blend) |
| [殻付きの卵](../../works/bread/egg.glb) | 5,968 | [egg.blend](../../scripts/bread/egg.blend) |
| [陶器のぶどう酒杯](../../works/bread/wine-cup.glb) | 12,624 | [wine-cup.blend](../../scripts/bread/wine-cup.blend) |
| [たくあん](../../works/bread/pickled-radish.glb) | 4,668 | [pickled-radish.blend](../../scripts/bread/pickled-radish.blend) |
| [イナゴマメのさや](../../works/bread/carob.glb) | 4,552 | [carob.blend](../../scripts/bread/carob.blend) |

豆スープは半透明の液面を使い、いんげん豆、にんじん、セロリを異なる深さに置いた。ブロッコリーは4本の太い枝の先を15房に分け、表面に345粒の花蕾を付けた。

## 評価と改稿

すべてAIによる評価で、子どもによる試写や、耳での確かめはまだ行っていない。初見の読み手は、毎回、狙いも点も前の稿も知らせていない別のエージェント。

| 項目 | 初稿（言葉だけ） | 第2稿＋絵コンテ | 第3稿＋絵コンテ | 第4稿＋絵コンテ | 第7稿＋絵コンテ | 第9稿＋絵コンテ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 要点（20） | 14 | 16 | 16 | 16 | 17 | 17 |
| 物語のつながり（20） | 13 | 14 | 14 | 15 | 16 | 16 |
| 10歳に分かる（20） | 12 | 13 | 13 | 13 | 14 | 14 |
| 飽きさせない（15） | 9 | 10 | 9 | 10 | 11 | 11 |
| 事実と敬意（15） | 12 | 12 | 12 | 12 | 13 | 13 |
| 絵で伝える力（10） | 8 | 6 | 6 | 6 | 6 | 6 |
| **合計（100）** | **68** | **71** | **70** | **72** | **77** | **77** |
| 教養（10） | 7 | 8 | 7 | 8 | 9 | 9 |
| 物語（10） | 6 | 7 | 6 | 6 | 7 | 7 |
| **計（20）** | **13** | **15** | **13** | **14** | **16** | **16** |

第9稿は、第7稿の上位6つを直しても、点が変わらなかった。同じ指摘は出なかったが、直しで新しく生まれた分かりにくさ（内側の筒が「うばわれる物がほとんど無い」のに「もろくなる」、毒ガスがアンモニアからできたように聞こえる）などが、同じだけ点を下げた。下の「第10稿」で直した。**第10稿は採点していない。** 題材を選んだときの見立て（教養10・物語7）には、あと1点。

採点の6回と、言葉だけの読み1回の、7回ともいちばんに挙がったのは、「破れて困っている筒に、穴を開けた」。

### 主な改稿

1. **第2〜5稿**　言葉の説明、史料との違い、小道具と絵を直した。構成は初稿のまま。
2. **第6・7稿**　構成から作り直した。
   - 答えを言う題（「破れる筒に、穴を開けた」）をやめ、始めの13秒で筒を破る。破れる所まで3分48秒かかっていた。
   - 二枚の食パン、オスミウム、川のよごれ、生地と筒の比べ方を外し、580秒から546秒にした。
   - 「食べ物が足りなくなる」という心配を、始めと3場面に足した。
   - 穴の無い壁と穴のある壁を、左右に並べた。
   - 顔の無い人形を、共通の人の仕組みの役者に替えた。
   - 進歩は止められない、というボッシュの原稿の言葉から、結びを作った。
3. **第8稿**　採点で出た物を、まとめて直した。
   - 言葉：鋼は鉄に炭素をまぜた物（6-6）、内側の筒はもろくなっても後ろからささえられること（9-3）、火薬にも窒素がいること（11-2）、結びを「逃がす道」の言葉にそろえること（12-1・12-2）、9-6の朗読を原文の「多かれ少なかれ」に近い言い方に戻すこと。
   - 絵：しずくの寄りと二人の顔、二本目が破れる瞬間と肩を落とす顔、けんび鏡の机、粒の影、十人のうち五人の絵、分かれ道の手前の一人。外側の筒の穴が、ドリルを当てる前から見えていたのを、当てた所から開くように直した。
4. **第9稿**　採点の上位6つのうち、まだ残っていた物を直した。
   - 内側の鉄がこわれにくいわけ（8-3）。BASF の資料の「low-carbon soft iron」に合わせ、「炭素が、とても少ないので、うばわれる物も、ほとんどありません」と言い、二つの鉄を丸い絵で並べた。「うばわれない」とは言わない。講演では、内側の筒も、のちにもろくなっている（9-3で言う）。
   - 気体が出られないわけ（7-2）。「粒が大きくて」を足した。気体が中に閉じこめられることは講演の注にあり、粒の大きさは一般の知識。
   - しずく（4-7）。管の先と、落ちた水面を、画面いっぱいに見せる。
   - 9-7 を短くし、炎の絵をやめ、穴の開いた筒が並ぶ絵から工場の柱の列へつないだ。「熱で弱った筒が、何度も破れた」ことは、講演にあるので残した。
   - 7-3 は、顔が見える向きに替えた。口ひげは焦げ茶にし、唇と分けた。
   - 結び（12-2・12-3）。「それを、決めるのは……」から「人です」へ落ちる形にした。
5. **第10稿**　第9稿の採点の上位6つと、壊れて見える所を直した。
   - 破裂（5-6）。破れる瞬間は、部屋にだれもいない。暗くしてから、あとで見くらべるボッシュの顔へ移る。
   - 火薬の約束（11-3・11-4）。船の道がふさがれ、チリ硝石が届かなくなったことを先に言い、止まった船を見せる。3場面の硝石が、ここで戻る。
   - 穴の答え（9-2・9-3）。「もれるのは、この水素だけ。ほんの、少しです」を足した。講演の "Diffusion losses are minimal" による。内側の筒は「もし、弱っても」と言う。
   - 犯人当て（6-3〜6-5）。考える間の前は、窒素と水素の手がかりを両方出し、「はじめに疑われたのは、窒素」は、間のあとで言う。
   - 毒ガス（11-5）。「アンモニアとは別の、塩素などの毒ガス」と言う。
   - 結び（12-2・12-3）。「どこへ向かう道を作るのかは、選べます」と言い切り、問いと答えの間に別の文がはさまらないようにした。
   - 絵：厚い筒を、内側の筒の約4倍の厚さに見えるように作り直した。工場の柱に穴、ドリルに台、当て板の鋼に炭素を足した。けんび鏡が顔に重ならないように人をずらし、椅子の背、机の灯り、天板とパン、端に映る手を直した。
   - 「人は、どんどんふえていました」（1-6）を足し、3-4の同じ言い方をやめた。

### 史料照合

7回。「必ず直す」は、初稿と第2稿で出た物のほか、第6稿で2件、第7稿で1件（引用の位置）出て、全部直した。第8〜10稿で変えた言葉は、自分で講演と BASF の資料の本文と照らした（内側の筒の鉄、閉じこめられた気体、熱で弱った筒、もれる水素の量、1914年の硝石の不足）。最初の毒ガスが塩素だったことは、Science History Institute のハーバー伝で確かめた。

### 残る弱い所

- 7〜9場面は、断面の絵が多い。間に人の顔を入れたが、約1分半は断面が続く。
- 最初の細長い筒、穴を開けた太い筒、工場の細い柱は形が違う。札でつないでいる。
- 人の気持ちが動く所は、記録で言える所（困った、単純だった、後悔）だけなので、少ない。

## 確認結果

2026-12-27、第10稿。

- `test/bread.test.ts` と `test/kept-files.test.ts`：28件すべて合格（台本の行と絵の対応、引用元、予想の間、秒の数え方、無言の終わり、出典字幕、小道具23点の容量と GLB の検査）。
- 第9稿で、全行の静止画（1行に2コマ、計158コマ）を書き出して見た。第10稿は、直した所だけを、もう一度書き出して見た。
- `play.html`（約10.5 MB）：同じ時刻の再描画が一致（14コマ）、12場面の切り替え、2.5秒の再生、幅390と1280ではみ出しなし、外への通信0。
- まだの物：録音、BGM、効果音、音付きの `play.html`、収録後の読みの検証、録音の長さに合わせた秒の調整。

2026-12-28、終幕の字幕を追加。

- 全15,516コマ。最後の語りは623.21秒で終わる。15,010コマ目（0始まり、625.42秒）から叔父と甥の字幕、15,228コマ目（634.50秒）から出典の字幕。644.50秒で暗転を始める。
- 音付きの `play.html` を消音の Chromium で再生し、字幕が重ならずに切り替わること、食卓と麦畑へそれぞれ戻してもその時刻の字幕だけが出ることを確認した。

2026-12-28、帆船の共用とBGMの追加。

- 113.79秒と544秒の絵を旧稿と比較した。前と中央の横帆、船首の三角帆、船尾の縦帆が見え、航路の矢印が船首に重ならない。
- 題と終幕を含む14曲すべてが担当する区間より長い。再生用MP3を48 kHzのステレオに戻し、語りだけの前版との差を左右別に測定した。79行のうち語りと伴奏の音量差が最も小さいのは10-6の9.23 dB。全編のピークは−3.57 dBFS。

2026-12-31、効果音を合わせた。

- 15.675秒と235.975秒の筒の破断、390.400秒のドリル、413.767秒の気体の音に、他作品の効果音を使った。破断の前後と、ドリルと気体が動くところを撮り、合成の時刻と照合した。
- 再生用MP3は646.50秒でピークは−3.6 dBFS。語り79行、BGM14曲、終幕の字幕の時刻を引き継いだ。
- 共通プレーヤーをオフライン・消音で開き、効果音と出典字幕の区間の4回のシーク、短い再生と停止を確認した。音量は測定で確認した。
