# 値から作る部屋

窓の数、扉の位置、天井の高さ、壁の材料、様式などの値から、部屋を1つ作ります。住まいのほか、[近代と現代のオフィス](#オフィス)、ガレージ、倉庫も作れます。`planRoom` と `buildRoom` で床・壁・天井・窓・扉・シャッター・柱・灯りを作り、窓にカーテンやブラインドを付けたり、壁際に書類棚を置いたりできます。見本とシアターでは、ここに[窓からの眺め](#窓からの眺め)を重ねられます。

```ts
import { buildRoom, planRoom } from "../src/rooms";

const plan = planRoom({ style: "japanese", wide: 7 }, 5); // 値と種 → 計画
const room = buildRoom(plan); // 計画 → 形
room.pieces; // 部位ごとの名前・材料の名前・形
room.lamps; // 灯りの場所と大きさ
room.over([0, 0]); // その場所の天井の高さ
```

シアターでは、ふだんの室内の舞台 `room` として使います（[舞台として](#舞台として)）。飛行機や電車の室内は[別の関数](cabins.md)で作ります。

## 試す

```sh
bun scripts/room.ts                                   # 値の一覧と、様式ごとのふつうの値
bun scripts/room.ts page                              # つまみで試す HTML を1つ作る。サーバー無しで開ける
bun scripts/room.ts page --outside=pond --season=autumn --window=fixed --close  # 秋の池が見える窓から始める
bun scripts/room.ts japanese loft                     # 様式ごとに、昼・夕方・夜・上からの絵
bun scripts/room.ts medieval --shape=round --wide=8   # 値を選んだ1枚
bun scripts/room.ts japanese --window=sliding --outside=pond --farView=mountains --season=autumn --hour=evening --weather=rain --close
bun scripts/room.ts garage --gateOpen=1               # 戸を上げたガレージ
bun scripts/room.ts page --style=office --outside=city # ビル街を望む現代のオフィスから始める
bun scripts/room.ts period-office --outside=houses    # 近代の事務室
bun scripts/room.ts 計画.json --glb                   # 手で直した計画から。GLB も作る
```

出る所は `verification-reports/interior/` です。

## オフィス

| 様式 | 部屋のつくり | シアターの机と椅子 |
| --- | --- | --- |
| 近代の事務室 `period-office` | 20世紀初頭を想定。木の腰壁、寄木の床、縦長の上げ下げ窓、束ねたえんじ色のカーテン、帳簿の木棚、吊り灯 | 引き出し付きの胡桃の机と木の椅子 |
| 現代のオフィス `office` | 灰青色の壁、絨毯、引き違い窓、半分ほど下げたブラインド、ファイルと保存箱のスチール棚、蛍光灯 | 白い天板に鋼の脚の机と布張りの椅子 |

例えば、2000年代のビル街にある事務所をシアターで使う場合は、次のように書きます。窓の外の景色は様式と別に選べます。

```json
{ "like": "room", "values": { "style": "office", "outside": "city", "blind": 0.48 } }
```

- `windowRow: "yes"` で、奥の壁から順に窓をまとめます。丸い部屋は曲面に沿って並びます。
- `filing` は `ledgers`（帳簿）、`binders`（ファイル）、`none`（なし）から選べます。奥のまっすぐな壁の両端に、窓や扉を避けて置きます。片側だけ入れば1台、両方入らなければ計画の `told` に記録します。
- `blind` は上が平らな窓に付ける横型ブラインドです。0 は無し、1 で下まで下ろします。羽根のすき間からは外が見えます。
- `curtain` は `pair`（両開き）、`left`・`right`（指定した側へ寄せる片開き）、`tied`（左右で束ねる）、`none`（なし）です。`curtainOpen` は 0 で閉じ、1 で開きます。`curtainStuff` で布を選び、`curtainLength` で窓台の下まで（`sill`）か床近くまで（`floor`）にします。[単体の部品](things.md)としても使えます。
- どの様式にもカーテンとブラインドを付けられます。両方を付けるとカーテンが室内側に来ます。下げ幅と開き具合に合わせて、窓から入る光の量が変わります。

## 窓からの眺め

`rooms.html` を開き、「窓の外」で景色を選びます。「窓に寄る」で最初の窓に近づき、「正面に戻す」で部屋全体を見渡せます。「動かす」で雨や雪、波が動きます。部屋の様式を替えても、景色の設定は残ります。障子と中華の格子の紙は光だけを通すので、外を見たいときは「窓の種類」を引き違い窓やはめ殺しに替えます。

シアターでは、舞台 `room` の `values` に部屋と景色の値を一緒に書きます。編集画面では場面の「部屋のつくり」から選べます。例えば次の和室では、どの窓からも同じ池と山が見え、窓辺を歩くと手前の木ほど大きく動いて見えます。

```json
{
  "like": "room",
  "values": {
    "style": "japanese", "window": "sliding",
    "outside": "pond", "farView": "mountains", "season": "autumn"
  }
}
```

| 値 | 選べるもの |
| --- | --- |
| 窓の外 `outside` | 山 `mountains`、宇宙 `space`、都市 `city`、住宅街 `houses`、高層ビル `towers`、商店街 `shops`、森 `forest`、池 `pond`、海 `sea`、芝生と花壇の庭 `yard`、小径と灯籠のある庭園 `garden`。初めは木立 `plain` |
| 遠景 `farView` | 景色に合わせる `auto`、空だけ `sky`、山 `mountains`、森 `forest`、都市 `city` |
| 季節 `season` | 春 `spring`、夏 `summer`、秋 `autumn`、冬 `winter`。おまかせ `auto` は春、雪のときは冬。季節を決めた場合は天気を替えてもそのまま |
| 向き `outsideTurn` | −180〜180度。正の値で景色が右へ回る |
| 床の高さ `outsideHeight` | その景色での標準の高さから、床をさらに0〜60 m上げる |
| 景色の種 `outsideSeed` | 0〜9999の整数。初めは1。室内の配置を保って木や建物の並びを替える |

時刻と天気は場面の `time` と `weather` に従います。見本では、朝・昼・夕方・夜と、晴れ・曇り・雨・雪・霧を絵の下で選べます。冬の晴れは落葉、雪の日には積雪も見えます。宇宙では地上の遠景、高さ、天気、季節は使いません。

外の値を全て省いたときは、従来のぼかした空と木立です。外の景色は一室で共有する背景です。景色を替えても室内の道や立ち位置、見る場所は変わりません。部屋の計画 JSON と GLB に景色は入りません。景色を再現するには見本の「作品の舞台」に出る値を使います。

## 層

| 場所 | 受け持つこと | 読む物 |
| --- | --- | --- |
| `src/algorithms/rooms/` | 値から計画、計画から殻、光が届くかの計算。材料の名前の意味は知らない | `algorithms` だけ |
| `src/algorithms/outside.ts` | 窓外の値の表と、種から決まる建物や木の配置 | `algorithms` だけ |
| `src/parts/outside/` | 建物や木の形、空・地面・水面、季節や天気による見た目 | `algorithms`、`parts/climate`、three.js |
| `src/things/` の `window`・`curtain`・`door`・`gate`・`pillar`・`lamp` | 壁に入れる物、立てる物、下げる物。1つずつでも[使える](things.md) | `algorithms`、材料の名前の型 |
| `src/parts/rooms/` | 壁・床・天井の材料。色と、模様を描く GLSL | `parts/household` |
| `src/rooms/` | 値の表と様式。殻に物を取り付けて部屋にする | `algorithms`、`things`、材料の名前 |
| `src/stages/rooms/` | 部屋を舞台にする。机と席、立ち位置、道、見る場所、時刻の光 | 上の全部、three.js |

## 値

値は `src/rooms/values.ts` の `roomValues` にあります。どれも省けます。省いた値は様式が決め、書いた値はいつも様式に勝ちます。

| 分け | 値 |
| --- | --- |
| 様式 | `style`：`western`（洋風）・`japanese`（和風）・`chinese`（中華風）・`middle-eastern`（中東風）・`medieval`（中世の城）・`loft`（煉瓦のロフト）・`garage`（ガレージ）・`warehouse`（倉庫）・`period-office`（近代の事務室）・`office`（現代のオフィス） |
| 窓まわりと棚 | [窓の並び、ブラインド、カーテン、書類棚](#オフィス)を `windowRow`、`blind`、`curtain`・`curtainOpen`・`curtainStuff`・`curtainLength`、`filing` で指定 |
| 間取り | `shape`（`box` 長方形・`L`・`T`・`bay` 奥に張り出し・`hexagon`・`octagon`・`round` 円に近い多角形）、`wide` 3〜12 m、`deep` 3〜10 m |
| 天井 | `high` 2.1〜5 m（壁の高さ）、`ceiling`（`flat` 平ら・`shed` 片流れ・`gable` 切妻）、`rise` 0.3〜2.5 m（上がる分）、`beams`（なし・細い竿縁・梁・太い梁・鉄骨。鉄骨は、H形の梁に細い母屋が渡る）、`crown`（天井の縁の飾り） |
| 窓 | `windows` 0〜12、`window`（上げ下げ・外開き・引き違い・細かい格子・はめ殺し・障子・中華の格子・透かし彫り）、`windowHead`（上の形。平ら・アーチ・丸・尖り・馬蹄）、`windowWide`・`windowHigh`・`windowLow`（窓台の高さ。3.4 m まで上げると高窓になる） |
| 扉 | `doors` 0〜3、`door`（鏡板・平ら・板張り・両開き・引き戸・ガラス・格子・扉の無い開口）、`doorHead`、`doorWide`・`doorHigh`、`doorOpen` 0〜1（開き具合） |
| シャッター | `gates` 0〜3（扉とは別に付く、車の入る大きな戸）、`gate`（`shutter` 箱に巻き上がる・`sectional` 板が天井の下へ滑り込む）、`gateWide` 1.8〜5 m、`gateHigh` 2〜4 m（上の0.3 m は、戸が上がる先）、`gateOpen` 0〜1（上がり具合） |
| 柱 | `pillars` 0〜8、`pillar`（角・丸・台と頭のある柱・石に載る丸太・細い柱・H形鋼）、`pillarWide`、`posts`（壁の中の柱の間隔。0 は無し） |
| 灯り | `lamps` 0〜8、`lamp`（シャンデリア・傘・蛍光灯・天井に付く丸い灯り・紙の丸い灯り・中華の灯籠・透かしの真鍮・ろうそくの輪・高い天井の笠） |
| 材料 | `wallStuff`、`dado`（腰壁）と `dadoHigh`、`floorStuff`、`ceilingStuff`、`trimStuff`（枠・幅木・梁）、`windowStuff`、`doorStuff`、`gateStuff`、`pillarStuff` |
| 見切り | `skirting`（幅木の高さ）、`casing`（窓と扉の額縁の幅） |
| 日 | `sun`：日の差す側。`front`・`left`・`right`、`none`（日の入らない部屋） |

- 知らない名前、範囲の外、選択肢に無い言葉は `RangeError` で止めます。
- 値どうしの無理（窓が壁に入りきらないなど）では止まりません。入る分だけ作り、できなかったことを計画の `told` に文で書きます。
- 同じ値と種からは、同じ部屋ができます。

### シャッター

- 奥の壁から付き、2つ目からは別の壁へ回ります（丸い部屋では、奥に並びます）。入る幅まで狭くし、1.8 m でも入らなければ作らずに `told` に書きます。丸い部屋では狭くしません。
- 上げた分だけ、下から日が入り、外の舗装した前庭が見えます。閉めると、日は入りません。
- `sectional` のレールは、部屋の奥行きに合わせて短くなります。板が全部は上がらない部屋では、上がった高さを `told` に書きます。
- `sectional` 同士のレールが天井の下でぶつかる所では、後の戸を `shutter` に替えて、`told` に書きます。
- 梁のある天井では、梁に当たらない高さまで低くします。
- シャッターの前には柱を立てません。`sectional` のレールがある所には、閉まっていても灯りを吊りません。

## 計画

`planRoom` が返すのは、ただの JSON です。壁ごとに、窓と扉の位置・大きさ・種類・材料が並びます。窓を1つだけ動かす、壁を1枚だけ煉瓦にする、扉を1つだけ引き戸にする、といった直しは計画の側でします。手で直した計画も `buildRoom` が受け取ります。壁からはみ出す窓や重なる窓、自分と交わる壁などは、何が悪いかを付けて `RangeError` で止めます。

## 足し方

部屋の様式や形は、[合う物が無いときだけ](../.agents/skills/film-assets/SKILL.md#作ってよいとき)足します。先に `bun scripts/search.ts find "畳の部屋"` で、いまある物を探します。

- **窓・扉・シャッター・灯り・柱の種類。** `src/things/` の物に種類を1つ書き、`src/algorithms/rooms/kinds.ts` の表に1行足します。窓は光を通す割合、灯りは下がる長さと幅も書きます。
- **材料。** `src/parts/rooms/kinds.ts` に色を、模様があれば `looks-glsl.ts` に描き方を足し、`src/rooms/values.ts` の一覧に名前を足します。
- **様式。** `src/rooms/values.ts` の `styles` に、洋風と違う値だけを書きます。

足したら `bun scripts/room.ts <様式>` の絵を見ます。

## 舞台として

登録名は `room` です。場面の `stage` に `room` と書くと、ふつうの洋間になります。値を選ぶときは、作品に自分の舞台を書きます（[作品の舞台](play.md#作品の舞台)）。[制作画面](../studio/README.md)では、場面の設定の「部屋のつくり」で選びます。

```json
"stages": {
  "tea-room": { "name": "祖母の座敷", "like": "room", "values": { "style": "japanese" } }
}
```

決まった立ち位置と机で足りない場所（法廷、教室、店など）は、`set` に置く物と立ち位置を書いて[組み立てます](play.md#部屋を組み立てる)。その部屋では、下の表の名前は使えず、`set` に書いた名前を使います。

`set` の無い部屋では、どんな値でも、使える名前は同じです。値を替えても、台本はそのまま演じられます。ただし、ろうそくの部屋と、様式が `medieval` の部屋には、灯りのスイッチ `light` がありません。机を置かない部屋（下の `table`）には、机の上と席の名前がありません。

| 名前 | 中身 |
| --- | --- |
| 立ち位置 | `behind-table`・`behind-table-beside`（机の向こう）、`floor-middle`・`floor-middle-beside`（部屋の真ん中）、`by-the-window`（窓辺）、`inside-door`（戸口）。窓が高くて外をのぞけない部屋の `by-the-window` は、上がったシャッターの前か、壁の前になる。`table` が `four` の部屋には、`before-table`・`before-table-beside`（机の手前）もある |
| 座る所 | `table-seat`・`table-seat-beside`。ふつうは丸椅子、畳の部屋では座布団と座卓、[オフィス](#オフィス)では背もたれのある椅子と机。`table` が `four` の部屋には、向かい側の `table-seat-across`・`table-seat-across-beside` もある |
| 置き場 | `table-middle`（机の真ん中）、席が四つの机なら `table-between`（向かい合う2人の間）、`table-left`・`table-right`（天板の前後中央で、左右に模型を並べる位置） |
| 備え付け | `light`（灯りのスイッチ）。夕方と夜、日の入らない部屋では、初めからついている。ろうそくの部屋、`medieval` の部屋、`switch` が `none` の部屋には無い |
| 見る場所 | `wide`・`medium`・`at-the-table`・`tabletop`・`at-the-window`・`at-the-door`・`above` |

- 舞台だけの値 `rug` で、机と席の下に敷物を敷けます（`persian`・`kilim`・`shag`・`red-carpet`・`rush-mat`・`sheepskin`。書かなければ無し）。大きさは机と席に合わせ、入らない部屋と、机を置かない部屋（`table: "none"`）には敷きません。座布団の部屋では、座布団が埋もれないように毛を短くします。敷物の上を歩いても、足音はその部屋の床の音です。
- 舞台だけの値 `table` を `none` にすると、机と席を置きません（書かなければ `wood`）。`table-seat`・`table-seat-beside`・`table-middle` と、見る場所 `tabletop` が無くなり、ほかの名前はそのままです。真ん中から奥の壁まで4 m 以上ある広間では、奥に立つ所が2つ増えます（`behind-the-middle`・`behind-the-middle-beside`）。真ん中に置いた大きな物を、向こう側から見る人のための所です。
- `table` を `four` にすると、机の両側に2席ずつ、4人で囲めます。手前の2人は、見る人に背を向けて座ります。`before-table` が `behind-table` の、`before-table-beside` が `behind-table-beside` の向かいです。4席が入らない部屋は、ほかの部屋と同じに、入るまで広げ、窓や柱を減らします。それでも入らなければ、ふつうの机（`wood`）に戻します。変えた値は、計画の `instead` に入ります。
- 舞台だけの値 `switch` を `none` にすると、戸口に灯りのスイッチを付けません（書かなければ `wall`）。電気の無い時代の部屋に使います。灯りは、夕方と夜につきます。
- 立ち位置、道、見る場所は、間取りから計算します（`places.ts`・`ways.ts`・`plan.ts`）。道は、壁・柱・机・立っている人をよけます。
- 机と6つの立ち位置が入らない部屋は、入るまで1.12倍、1.25倍に広げます。それでも入らなければ、柱・扉・シャッター・窓を少しずつ減らします。頼まれたとおりにできなかった値は、計画の `instead` に入り、再生の画面に「注意」として出ます。
- 手前の壁は、目が部屋の外にあるときは描きません（影と光の計算には残ります）。目が部屋の中に入ると、ほかの壁と同じに、腰壁・幅木・柱も付けて描くので、部屋の中からはどちらも向けます。手前の壁には窓も扉も付きません。GLB に書き出す部屋には入りません。
- 舞台の計画の `within` に、壁の角の位置と、柱・開いた扉の位置が入ります。肩越しの絵は、これを見て、壁と柱から 30 cm 以上離れ、相手の顔との間に壁の角も柱も無い所に目を置きます。
- 立ち位置は、全体の絵で柱の陰に入らない所から選びます。そういう所が無い部屋だけは、柱に隠れる人が出ます。
- 題材の足音は、作品に書いた床の材料（`floorStuff`）で決まります。音の対応は `scripts/sound/common.ts` の `feet` です。様式だけを書いて床を書かない部屋は、板の音になります。音の棚には部屋の床の音がまだ無いので、音を自分で書く作品（`sounds`）では、部屋の足音は鳴りません。
- 雨と雪は窓の外に降ります。室内の机や席は濡れません。
- 光は `light.ts` の時刻ごとの表と、壁と床の色から決まります。光が壁を抜けないように、床の場所ごとに、どの窓と灯りが見えるかを先に計算します。

### 扉を開けて入る

舞台 `room` の `values` に `"entrance": "swing"` を加えると、廊下の立ち位置 `outside-door` と備え付けの扉 `door` が使えます。`at-the-door` で室内から戸口を撮れます。

扉は室内側へ開きます。どちら側からも `"do": "use", "what": "door", "how": "open"` と書きます。

| 動作 | 開けるときの立ち位置 | 次の組の `walk` の行き先 |
| --- | --- | --- |
| 廊下から押して入る | `outside-door` | `floor-middle` または `inside-door` |
| 室内からノブを引いて出る | `inside-door` | `outside-door` |

室内の別の場所から出る場合は、最初に `inside-door` まで歩きます。扉を引くときは戸先の横に立ち、ノブから手を離してから敷居を越えます。`at-the-handle` で手元を撮れます。

廊下から `use` で扉を押し開け、次の組で `walk` を使います。戸口で止まる場合は行き先を `inside-door` にします。

```json
{
  "begins": { "at": { "guest": "outside-door" } },
  "beats": [
    { "id": "push", "events": [{ "id": "open", "do": "use", "who": "guest", "what": "door", "how": "open" }] },
    { "id": "enter", "events": [{ "id": "walk", "do": "walk", "who": "guest", "to": "floor-middle" }] }
  ]
}
```

扉が閉じている間は、どちら向きの通行も台本の検査で止まります。開けた扉は開いたままです。最初から開けておくなら `doorOpen` を 1 にして、歩く組だけを書きます。戸先の横に立てない間取りでは廊下からの操作だけが使えます。舞台の `fixtures.door.by` に操作できる立ち位置が並びます。

標準の洋間のほか、上が平らな片開き扉（`panelled`・`flush`・`plank`）が1枚で、幅0.8〜1.2 m、高さ1.95 m 以上の部屋で使えます。半開きの指定があるときや、扉を開き切って歩く場所が取れないときは、計画の `instead` に `entrance: "none"` が入ります。

## 確かめ方

```sh
bun test --environment=jsdom test/rooms.test.ts        # でたらめな値の部屋。形の不良、窓と壁の重なり、光の届き方
bun test --environment=jsdom test/room-stage.test.ts   # 様式とでたらめな部屋の、立ち位置・道・見る場所・スイッチ
bun run verify test/room-door.test.ts test/acting-door.test.ts  # 押して入る、引いて出る、閉じている間は通れない
bun test --environment=jsdom test/outside.test.ts      # 景色の配置、季節と天気、台本の値と直し
bun run test:browser browser/rooms.spec.ts             # 部屋の見本、窓外の見え方、同じ秒の絵
bun test --environment=jsdom test/own-stages.test.ts   # 作品の舞台の検査・直し・版・上演中の直し
bun run test:browser browser/stages.spec.ts -g room-   # 各様式で人の見え方、同じ秒の絵が同じこと、1枚の時間
```

## いまできないこと

- 書類棚の引き出しの開閉や、帳簿を手に取る動作はありません。カーテンとブラインドの開き具合は部屋を作るときに決まります。ガレージの作業台や車、倉庫の棚や荷はありません。
- 部屋の大きさは、倉庫でも幅12 m・奥行き10 m・壁の高さ5 m までです。
- 部屋は1階の1部屋です。続き間、階段、吹き抜け、曲面の壁はありません（円い部屋は多角形です）。
- 窓・シャッターと、上の入室用以外の扉の開き具合は値で決めます。入室用の扉を閉める動作はありません。
