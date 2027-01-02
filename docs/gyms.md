# 値から作る体育館とアリーナ

小学校の体育館から2万席のアリーナまでを、1つの作り手 `gym(値, 種)` が作ります。床の線、器具、舞台、固定の席、引き出しの席、屋根、窓、得点板、外の壁までが1つにまとまります。同じ体育館を、27通りの使い方に組み替えられます。

見本は、公表された床の広さと席の数から形の特徴を組んだ物です。図面からの再現ではなく、チームの印、広告、施設の名前は入れていません。

## 試す

```sh
bun scripts/gym.ts                                   # 値の一覧と、見本ごとの席の数
bun scripts/gym.ts courts                            # 見本ごとに、どの種目のコートが何面入るか
bun scripts/gym.ts page                              # つまみで試す HTML を1つ作る。サーバー無しで開ける
bun scripts/gym.ts glb junior-high                   # 見本を GLB に書き出す
bun scripts/gym.ts glb city-arena --use=basketball   # 値を変えて書き出す
bun scripts/gym.ts glb dojo --plain                  # Blender やほかのソフトで開くとき
```

出る所は `verification-reports/gyms/` です。

## 使う

```ts
import { examples } from "../src/algorithms/gym";
import { gymModel } from "../src/parts/gyms/three";
import { gymHall } from "../src/stages/gym";

const made = gymHall({ ...examples["town-hall"], use: "volleyball" }, 7);
const { group, show, near, light, dispose } = gymModel(made);
scene.add(group);
show("roof", false); // 上から見るときは屋根を隠す
light(1, 0.5); // 1つ目が外の明るさ、2つ目が館内の照明
near(camera.position); // カメラを動かすたびに呼ぶ。近くの席と物だけが細かい形になる
```

- 長さの単位はメートルで、上が +y、床が y = 0、床の中央が原点です。**床の長い方が z、固定の席の主な側が +x、舞台は −z の端**です。
- `gym`（`src/algorithms/gym`）は形と数だけを返し、three.js も画面も使いません。椅子、扉、ゴールのような物は名前と場所だけが `stood` に入ります。**`gymHall`（`src/stages/gym`）は、それを共用の物（`src/things`）で形にして `many` に足した物**です。ふつうはこちらを使います。

| 返る物 | 中身 |
| --- | --- |
| `shapes` | 層ごとの形。`floor`（床）、`sport`（コートとマット）、`stands`（スタンド）、`seats`（席）、`walls`（内側の壁）、`roof`（屋根と骨組み）、`fittings`（得点板とネット）、`outside`（外の壁と地面） |
| `seats` | 席1つずつの場所と向き、遠くから見るときの帯 |
| `many` | 同じ形を並べる物の場所。`near` より近くでは `shape`、遠くでは `far` を描く。`front` の物は壁に付いていて、裏からは描かない |
| `stood` | 共用の物の名前、値、場所 |
| `shared` | 外の木の場所。種類 `kind` と高さ `high` が付く。形は共用の木（`src/parts/trees/grove.ts`）で、`gymModel` が立てる |
| `people` | `fixed`（固定の席）、`pulled`（引き出した席）、`seats`（合計） |
| `lamps`・`views` | 照明の場所と、見る場所。`views` は `above`・`plan`・`floor`・`across`・`outside` と、あるときの `seat`・`top`・`stage`・`gallery` |
| `told` | 値どうしがぶつかったとき、変えた値と理由 |
| `notes` | `low`（天井が種目の規則に足りない）、`ice`（氷を張る設備が要る）、`apparatus`（入りきらない体操の器具がある） |
| `plan` | 配置の計画。コートの場所（`laid`）、体操の器具の場所（`gymnastics`）、催しの床（`space`）、入口 |

- **無理のある組み合わせは、入る分だけ作り、`told` に書きます。** 範囲の外の値は `RangeError` です。
- 値と種が同じなら、いつも同じ形になります。種で変わるのは木の並びだけです。

## 見本

`examples` に16の見本があります。右端は、引き出しの席をしまったとき、練習の間隔で入るコートの数です。

| 見本 | 何か | 床（m） | 中央の高さ（m） | 席 | バスケ・バレー・バドミントン・卓球・ハンドボール・柔道・剣道 |
| --- | --- | --- | --- | --- | --- |
| `primary-school` | 小学校の体育館 | 30×18 | 7.5 | 無し | 0・1・3・9・0・2・2 |
| `junior-high` | 中学校の体育館 | 34×24 | 8 | 無し | 1・2・4・12・0・2・6 |
| `high-school` | 高校の体育館 | 36×30 | 10 | 無し | 1・2・6・18・0・6・6 |
| `timber-school` | 木造の体育館 | 32×24.6 | 9.7 | 無し | 1・2・4・12・0・2・4 |
| `field-house` | アメリカの高校の体育館 | 36×34 | 8.5 | 0 ＋引き出し1,160 | 1・2・6・18・0・6・6 |
| `dojo` | 武道場 | 34×19 | 6.6 | 177 | 1・1・4・9・0・2・3 |
| `ward-centre` | 区のスポーツセンター | 36×30 | 10 | 256 | 1・2・6・18・0・6・6 |
| `town-hall` | 市の総合体育館 | 48×38 | 15 | 2,064 ＋引き出し1,476 | 2・3・12・24・1・8・12 |
| `city-arena` | 一周席の市民アリーナ | 60×39 | 12.5 | 2,874 | 3・4・14・36・1・15・15 |
| `prefecture-arena` | 県の総合体育館 | 78×48 | 20 | 5,372 | 4・4・20・52・3・18・24 |
| `martial-hall` | 八角形の武道館 | 52×48 | 27 | 11,560 | 2・3・10・32・0・12・12 |
| `bay-arena` | 1万5千席のアリーナ | 76×54 | 27 | 11,992 ＋引き出し3,408 | 4・8・24・61・3・24・24 |
| `island-arena` | 8千席のバスケのアリーナ | 61×48 | 22 | 5,596 ＋引き出し2,400 | 3・4・15・40・2・11・16 |
| `horseshoe-arena` | U字のアリーナ | 70×50 | 26 | 13,388 ＋引き出し1,920 | 4・6・20・48・2・16・20 |
| `garden-arena` | 2万席のアリーナ | 64×48 | 29 | 16,742 ＋引き出し2,592 | 3・4・15・44・2・15・20 |
| `ice-rink` | アイスアリーナ | 66×36 | 17 | 5,968 | 3・4・12・33・1・11・14 |

席の数と床の広さは、次の会場に近づけてあります。

| 見本 | 拠り所の会場 | 公表の数 |
| --- | --- | --- |
| `primary-school`・`junior-high` | 国の補助の基準の広さ | 小学校 894〜1,215 m²、中学校 1,138〜1,476 m²（器具室などを入れた広さ） |
| `ward-centre` | 横浜市の区のスポーツセンター | 1,039〜1,139 m²、席224〜480 |
| `town-hall` | 大田区総合体育館 | 48×38 m、固定約2,000と可動約2,000 |
| `city-arena` | 船橋アリーナ | 60×39 m、固定2,714と可動1,526 |
| `prefecture-arena` | あなぶきアリーナ香川 | 78×48 m、固定5,024 |
| `martial-hall` | 日本武道館 | 八角形、大道場は約2,500 m²、席は合わせて約11,000 |
| `bay-arena` | 有明アリーナ | 76×54 m、約15,000 |
| `island-arena` | 沖縄サントリーアリーナ | 61×48 m、固定約4,800と可動約2,500 |
| `horseshoe-arena` | IGアリーナ | 約4,600 m²、約15,000席、U字の上の階 |
| `garden-arena` | マディソン・スクエア・ガーデン | 19,812 |

## できる種目

`use` で選びます。大きさと余りはメートルで、余りは「横・縦」の順です。`level` は `everyday`（ふだん・練習）、`national`（国内の大会）、`world`（国際大会）で、大会ほど余りが広く、机や控えの椅子も出ます。

| `use` | 種目 | コートや台の大きさ（幅×長さ） | ふだんの余り | 国際大会の余り | 要る高さ |
| --- | --- | --- | --- | --- | --- |
| `basketball` | バスケットボール | 15.1×28.1 | 1.95・1.95 | 3.7・3.7 | 7、大会は14 |
| `threes` | 3人制バスケ | 15.1×11.1 | 1・1 | 1.5・2 | 7 |
| `volleyball` | バレーボール | 9×18 | 3・3 | 5・6.5 | 7、大会は12.5 |
| `badminton` | バドミントン | 6.1×13.4 | 1.5・2 | 2・2 | 6.1、大会は12 |
| `tabletennis` | 卓球 | 1.52×2.74 | 1.99・3.63 | 2.74・5.63 | 4、大会は5 |
| `handball` | ハンドボール | 20×40 | 1・2 | 4・5 | 7、大会は10 |
| `futsal` | フットサル | 20×40 | 1・1 | 3・3 | 7 |
| `tennis` | テニス | 10.97×23.77 | 3.05・5.48 | 3.66・6.4 | 9 |
| `takraw` | セパタクロー | 6.1×13.4 | 3・3 | 3・3 | 8 |
| `dodgeball` | ドッジボール | 7×14 | 1.5・3 | 3・3 | 5 |
| `goalball` | ゴールボール | 9×18 | 3・3 | 6・6 | 5 |
| `boccia` | ボッチャ | 6.08×12.58 | 1・1 | 2・2 | 5 |
| `rhythmic` | 新体操 | 14×14 | 1・1 | 2・2 | 8、大会は10 |
| `trampoline` | トランポリン | 8.1×11 | 2・1.5 | 3.45・2 | 8、大会は10 |
| `judo` | 柔道 | 8×8、大会は10×10 | 3・3 | 4・4 | 4.5 |
| `kendo` | 剣道 | 9×9、大会は11×11 | 1.5・1.5 | 1.5・1.5 | 4.5 |
| `karate` | 空手 | 8×8 | 1.5・1.5 | 2・2 | 4.5 |
| `taekwondo` | テコンドー | 8×8 | 1・1 | 2・2 | 4.5 |
| `wrestling` | レスリング | 12×12 | 0.5・0.5 | 1・1 | 4.5 |
| `fencing` | フェンシング | 1.5×14 | 1.5・2 | 3・3 | 4.5 |
| `boxing` | ボクシング | 7.8×7.8 | 1・1 | 2・2 | 4.5 |
| `weightlifting` | 重量挙げ | 4×4 | 1・1 | 3・3 | 4 |
| `icehockey` | アイスホッケー | 30×60 | 0.3・0.3 | 0.3・0.3 | 5 |
| `skating` | フィギュアスケート | 30×60 | 0.3・0.3 | 0.3・0.3 | 5 |

このほかに、`gymnastics`（体操競技）、`bare`（何も置かない）、`space`（催しの空間だけ）があります。

- **体操競技**は、ゆか、跳馬、あん馬、つり輪、平行棒、鉄棒、段違い平行棒、平均台を、それぞれの要る広さごと床に詰めます。入る限り間を空け、入らない器具は `plan.gymnastics.left` に出ます。国際大会では高さ0.9 m の台に載せます。
- **コートの数**は、縦と横のどちらに並べると多く入るかを比べて決めます。`courts` で上限、`lie` で向きを決められます。
- **床の線**は、`lines` が `many` ならバスケット、バレー、バドミントン、ハンドボールの線がいつも見え、種目ごとに色が違います。線の色に決まりは無いので、ここで決めた色です。
- **`space`（催し）は、覆いを敷いた空の床だけです。** 舞台もブースも置きません。使える形（`rooms`）、広さ（`area`）、高さ（`high`）を `plan.space` で渡します。

## 値

`kind` を選ぶと、書かなかった値はその種類のふつうの値になります。今の範囲とふつうの値は `bun scripts/gym.ts` が出します。

| `kind` | 何か |
| --- | --- |
| `school` | 日本の学校の体育館。奥に舞台、2階の通路、高い窓と足もとの窓 |
| `fieldhouse` | アメリカの高校の体育館。両側から木の長い席を引き出す |
| `dojo` | 武道場。低い木造で、片側に数列の席 |
| `town` | 市や区の体育館。1階分上がった固定の席の下から、引き出しの席が出る |
| `arena` | 席が一周するアリーナ。中央に大きな得点板を吊る |
| `octagon` | 八角形の武道館。角錐の屋根 |

**コート**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `courts` | コートの上限（0は入るだけ） | 0〜80 面 |
| `lie` | コートの向き | `auto`（多く入る向き）・`along`（床の長い向き）・`across`（床の短い向き） |
| `court` | コートの見せ方 | `lines`（線だけ）・`painted`（コートを塗り分ける）・`mat`（マットを敷く） |
| `lines` | いつもある線 | `none`（なし）・`few`（バスケとバレー）・`many`（5種目） |
| `gymnasts` | 体操の器具 | `both`（男女）・`men`（男子）・`women`（女子） |
| `nets` | 仕切りのネット | `none`（なし）・`between`（コートの間） |

**床と高さ**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `long` | 床の長さ | 16〜120 m |
| `wide` | 床の幅 | 12〜80 m |
| `plan` | 床の形 | `box`（四角）・`rounded`（角の丸い四角）・`octagon`（八角形） |
| `corner` | 角の丸み・切り落とし | 0.5〜30 m |
| `clear` | 中央の高さ（床から梁の下まで） | 5〜40 m |
| `floor` | 床の材料 | `maple`（かえで）・`beech`（ぶな）・`oak`（なら）・`grey`（灰色の床） |

**舞台と2階の通路**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `stage` | 舞台 | `none`（なし）・`end`（奥の端） |
| `stageWide` | 舞台の間口 | 6〜24 m |
| `stageDeep` | 舞台の奥行き | 3〜12 m |
| `stageHigh` | 舞台の床の高さ | 0.5〜1.3 m |
| `gallery` | 2階の通路の幅（0はなし） | 0〜3 m |
| `galleryHigh` | その高さ | 2.5〜6 m |
| `bars` | 肋木の数 | 0〜30 台 |
| `goals` | バスケットのゴール | `hung`（天井から吊る）・`wall`（壁に付ける）・`stands`（移動式の台） |

**固定の席**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `sides` | 席のある側 | `none`（なし）・`one`（片側）・`long`（両側）・`horseshoe`（U字）・`round`（一周） |
| `lift` | 最前列の高さ | 0.3〜8 m |
| `tiers` | 階の数 | 1〜4 |
| `rows` | 1階の列数 | 1〜40 列 |
| `upper` | 上の階の列数 | 1〜30 列 |
| `ends` | 両端で減らす列数 | 0〜30 列 |
| `boxes` | 階の間の個室の段数 | 0〜3 段 |
| `over` | 上の階のせり出し | 0〜10 m |
| `tread` | 1列の奥行き | 0.7〜1.1 m |
| `seat` | 席の幅 | 0.42〜0.6 m |
| `sight` | 前の人の頭越しに見える余裕（cm） | 4〜15 cm |
| `steep` | 勾配の上限（度） | 15〜40 度 |
| `bench` | 座る物 | `chairs`（椅子）・`benches`（長い板） |
| `seats` | 席の色 | `blue`（青）・`green`（緑）・`red`（赤）・`orange`（橙）・`yellow`（黄）・`grey`（灰）・`wood`（木） |

**引き出しの席**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `pulled` | 今日は | `out`（引き出す）・`in`（しまう） |
| `pull` | 引き出す列数 | 0〜30 列 |
| `pullAt` | 引き出す側 | `one`（片側）・`long`（両側）・`round`（一周） |
| `pullRise` | 1列の高さ | 0.2〜0.42 m |

**屋根と窓**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `roof` | 屋根の形 | `gable`（切妻）・`arch`（かまぼこ形）・`flat`（平ら）・`dome`（浅いドーム）・`pyramid`（角錐） |
| `rise` | 中央のふくらみ（屋根の短い方の幅の4割まで） | 0〜30 m |
| `frame` | 骨組み | `steel`（鉄のトラス）・`timber`（集成材の梁） |
| `bay` | 骨組みの間隔 | 3〜14 m |
| `windows` | 窓 | `none`（なし）・`high`（高い所だけ）・`both`（高い所と床の近く） |
| `curtains` | カーテン | `none`（なし）・`open`（開ける）・`drawn`（閉める） |
| `cover` | 屋根の色 | `grey`（灰）・`green`（緑）・`blue`（青）・`red`（赤）・`white`（白） |

**設備と仕上げ**

| 値 | 何か | 範囲 |
| --- | --- | --- |
| `board` | 得点板 | `none`（なし）・`wall`（壁）・`centre`（中央に吊る） |
| `boardWide` | 得点板の幅 | 2〜16 m |
| `ribbon` | 帯の画面 | `no`（なし）・`yes`（あり） |
| `inside` | 内装 | `wood`（木と白い壁）・`white`（白）・`concrete`（コンクリート）・`dark`（暗い色） |
| `finish` | 外壁 | `concrete`（コンクリート）・`white`（白い板）・`steel`（鉄の板）・`brick`（れんが）・`timber`（木）・`glass`（ガラス） |
| `around` | まわりの木 | `trees`（植える）・`none`（なし） |
| `detail` | 細かい物 | `fine`（作る）・`plain`（作らない（軽い）） |

## 組み方の決まり

- **線と器具**　コートの線、ネットの高さ、ゴールの大きさ、器具の高さは競技の規則の寸法です。バスケットのリングは高さ3.05 m、中心がエンドラインの内側から1.575 m です。
- **ゴールの付け方**　`goals` が `hung` なら天井の梁から、`wall` なら壁から、`stands` なら移動式の台です。壁や梁が遠すぎるときは台にします。学校では、2階の通路の下に練習用のゴールがいつもあります。
- **高さ**　`clear` は床の中央から、いちばん低い梁までです。最後の列の人の頭の上が2.5 m 空くように、足りなければ屋根を上げ、`told` に書きます。
- **固定の席**　床を囲む1本の輪に沿って並べます。後ろの人の目が、前の人の目の `sight` cm 上を通る高さにし、`steep` 度で止めます。作り方は[競技場](stadiums.md)と同じ物です。
- **引き出しの席**　`pulled` が `out` なら床の上へ出て、使える床が狭くなります。`in` なら壁ぎわに畳まれます。床が幅11 m、長さ16 m より狭くなる列は出しません。
- **窓の光**　屋根と壁は影を落としません。館内の明るさは空の明るさとして計算します。

これらは [`test/gym.test.ts`](../test/gym.test.ts) が、16の見本、27の使い方、値をでたらめに変えた60の体育館で確かめます。

## 使っている共用の物

新しい形を増やさないよう、置く物は `src/things` と `src/parts/trees` の物を使います。

| 共用の物 | 使う所 |
| --- | --- |
| `chair`・`table` | 選手の控え、記録と審判の机 |
| `door`・`gate`・`window` | 館内と玄関の扉、器具室のシャッター、窓 |
| `curtain` | 窓のカーテン、舞台の幕 |
| `lamp`・`lamppost`・`bench` | 天井の照明、外の街灯とベンチ |
| `bin`・`bigscreen` | フェンシングの端の箱、柔道の画面 |
| 木（`src/parts/trees/grove.ts`） | 外の並木。学校はサクラ、ほかはケヤキ |

**足した物は11です。** 競技の器具で、リポジトリに無かった物だけです。どれも `src/things` に置いたので、ほかの場面でも使えます。

| 足した物 | 何か | 無かった理由 |
| --- | --- | --- |
| `basketgoal` | 室内のバスケットゴール（台・吊り・壁） | ある `props/basketball-hoop` は屋外の1本柱だけ |
| `ballgoal` | ハンドボール、フットサル、ゴールボール、アイスホッケーのゴール | ある `props/soccer-goal` は幅7.32 m のサッカー用だけ |
| `courtnet` | バレー、バドミントン、テニスなどのネットと柱 | 無い |
| `refstand`・`surround` | 審判台、コートを囲む無地の低い板 | 無い |
| `tabletennis` | 卓球台 | ある `table` にはネットも線も無く、大きさも違う |
| `apparatus` | 体操の器具8種 | 無い |
| `trampoline`・`boxingring`・`barbell`・`wallbars` | トランポリン、リング、バーベル、肋木 | 無い |

## 重さ

`near` を呼ぶと、近くの席と物だけが細かい形になり、遠くの物は簡単な形になります。館内にいる間、外の木は遠くの形で描きます。

遠くの形は、共用の物の形から計算で作ります（`src/parts/gyms/afar.ts`）。箱や棒は、同じ長さと太さの箱に、丸い物は8角に、残りは近い頂点を1つにまとめます。置いた物は、どれだけ離れても消えません。椅子の脚、ゴールの柱、天井の照明も残ります。数の少ない物は、いつも元の形のままです。

描く三角形の数と、描く命令の数です（画面に入る物だけでなく、その見る所で出す層の全部を数えた値）。

| 見本 | 外から | 床から | 席から | GLB |
| --- | --- | --- | --- | --- |
| `junior-high` | 5.8万、45 | 5.0万、44 | － | 0.40 MB |
| `town-hall` | 7.3万、42 | 9.3万、41 | 12.1万、42 | 0.43 MB |
| `prefecture-arena` | 5.9万、42 | 11.1万、45 | 11.9万、45 | 0.61 MB |
| `bay-arena` | 8.7万、36 | 18.5万、42 | 19.9万、42 | 0.77 MB |
| `garden-arena` | 9.3万、36 | 19.4万、45 | 21.1万、45 | 0.92 MB |

GLB には、置いた物が全部入ります。多い物は遠くの形です。

GLB は meshopt で詰めてあり、読む側に対応が要ります。Blender などでは `--plain` を使います。大きさは3〜4倍です。`detail` を `plain` にすると、手すりなどの細かい物を作りません。

## 寸法の拠り所

| 事柄 | 出どころ |
| --- | --- |
| バスケットボールのコート、余り2 m、高さ7 m、器具 | [FIBA の規則](https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-v10.pdf)、[器具の規則](https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf) |
| バレーボールのコート、余り、高さ、ネット | [FIVB の規則](https://www.fivb.com/volleyball/the-game/official-volleyball-rules/) |
| バドミントン | [BWF の競技規則の写し](https://cob.org/wp-content/uploads/Section-4.1-Laws-of-Badminton-29-May-2023-V2.1.pdf) |
| 卓球の台と競技の広さ | [香港中文大学の国際規則の教材](https://www.cuhk.edu.hk/peu/Intranet/subjectmaterials/handouts/2025/NITT_e.pdf)、[イングランド卓球協会の文書](https://www.tabletennisengland.co.uk/content/uploads/2022/05/01-IDTT-Document-May-2022.pdf) |
| ハンドボールのコートとゴール | [IHF の規則](https://www.ihf.info/node/8127) |
| 体操の器具の高さと大きさ | [FIG の器具の規格](https://www.gymnasticsontario.ca/download/523/fig-technical-documents-resources/49077/fig-apparatus-norms-en-march-2021.pdf) |
| ほかの種目のコートの大きさ | それぞれの国際競技団体の規則。ボッチャは英国の団体の資料 |
| 学校の体育館の広さ | [栃木県教育委員会の整備資格面積の表](https://www.pref.tochigi.lg.jp/m02/education/kyouikuzenpan/keikaku/documents/documents/p5seibisikakumenseki.pdf) |
| 船橋アリーナ | [船橋市の施設概要](https://www.city.funabashi.lg.jp/shisei/shiteikanri/003/16/p137770_d/fil/04_sisetugaiyou-ari-na.pdf) |
| 大田区総合体育館 | [大田区の案内](https://www.city.ota.tokyo.jp/shisetsu/sports/sogotaiikukan.html) |
| あなぶきアリーナ香川 | [香川県の実施設計の概要](https://www.pref.kagawa.lg.jp/_res/projects/default_project/_page_/001/020/628/zissisekkeigaiyo.pdf) |
| 有明アリーナ | [利用案内](https://ariake-arena.tokyo/wp-content/themes/ariake-arena/assets/images/page/riyoannai.pdf) |
| 沖縄サントリーアリーナ | [利用の手引き](https://mice.okinawastory.jp/root/wp-content/uploads/2019/12/沖縄サントリーアリーナ利用手引き.pdf) |
| IGアリーナ | [愛知県の案内](https://www.pref.aichi.jp/soshiki/kokusai-arena/kokusai-arena.html) |

**資料で確かめられず、推定した所**

- 国際大会のゆかの台の高さ（0.9 m）、体操の会場全体の並べ方、跳馬の助走のマットの色
- ドッジボールのコートの公式の大きさ。競技団体で違うので、よくある7×14 m にした
- ふだんのハンドボールとフットサルに要る天井の高さ、`national` の余りのうち資料が1つしか無い種目
- アイスホッケーの端の区域の点の細かい位置、ゴール前の半円の形
- 2階の通路の幅、窓の大きさ、壁の板張りの高さ、内装と線の色
- 実在の会場のスタンドの勾配。席の数と床の広さだけを合わせた

## 決まりと限り

- 人は入っていません。更衣室、器具室の中、通路の中は作りません。
- 印、広告、字は入れません。得点板の数字は決まった見本の数字です。
- 大会の開催を認める基準を満たすかどうかは、この形からは言えません。

## ファイル

| 場所 | 中身 |
| --- | --- |
| `src/algorithms/gym/values.ts`・`examples.ts` | 値の表、種類ごとのふつうの値、見本 |
| `rules.ts`・`marks.ts`・`gear.ts`・`gymnastics.ts` | 種目ごとの広さ、線、器具、体操の詰め方 |
| `hall.ts`・`banks.ts`・`roof.ts`・`walls.ts`・`fittings.ts` | 床と席の計画、引き出しの席、屋根、壁と窓と玄関、得点板と照明とリンク |
| `src/parts/venues/seated.ts` | 席のある場所を three.js で描く。競技場と共用 |
| `src/parts/gyms/` | 体育館の three.js、共用の物を並べる所（`standing.ts`）と、その遠くの形（`afar.ts`） |
| `src/stages/gym/index.ts` | 共用の物を立てた体育館 |
| `scripts/gym.ts`・`scripts/gyms/` | 一覧、つまみで試す HTML、GLB |
