# 船の舞台

[シアター](play.md#作品の舞台)で使える船の舞台は、甲板 `ship-deck`、船橋 `ship-bridge`、外から見た船 `ship-outside`、手漕ぎ舟の座席 `boat-seat` です。甲板・船橋・外からの舞台には同じ船種、寸法、塗装、種を指定すると、窓から見える船首や煙突の位置までそろいます。歩けるのは各場面の床です。甲板と船橋の間は場面を切り替えて移ります。

船の舞台と海中探索では船体も装備も寸法から作ります。舵輪、機関伝令器、双眼鏡、巻き上げ機、弁、短艇の吊り具、外輪の軸受の7点は共通です。これらのGLBを再生時に取得したり、単体のHTMLに埋め込んだりする必要はありません。外部アプリ用に一隻をまとめたGLBも書き出せます。

## まず見る

リポジトリの根で `bun scripts/ship.ts` を実行します。`verification-reports/parametric-ships-2026-12-27/` の `ships.html` はサーバーなしで開けます。船種、見る位置、時刻と天候、停泊・航行を選び、再生すると海面や外輪が動きます。「寸法・塗装を変える」を開くと各寸法、塗装、傷み、種を試せます。プレビューの変更は下記の書き出しには反映されません。水上の11船型と潜水艦2種は「海底の沈没船」で直立・横倒し・破断を切り替えられます。破断を選ぶと船尾からの位置を11〜89%で変えられます。船上の芝居には水上の船を使います。

「海から全景」ではドラッグで回転し、ホイールで拡大・縮小できます。Shift キーを押しながら横にドラッグすると船首・船尾に視点が移ります。ダブルクリックで最初の構図に戻ります。

同じ場所に、各船種の全景 `<kind>.glb` と計画 `<kind>.json`、海底の姿 `<kind>-wreck.glb` と損傷の指定 `<kind>-wreck.json` も出ます。全景は1隻を持ち出すための通常の GLB です。海、人物、カメラは含みません。バークの標準仕様は `barque`、測量仕様は `beagle` の名前で書き出します。`ships.html#beagle` で測量仕様を直接開けます。確認用のページだけを更新するときは `bun scripts/ship.ts --page` を使います。

## 二人乗りの帆船

[小舟の作り手](../src/things/boat.ts)で `kind: "sail"` を選び、`rig` で帆装を決めます。省略時は従来の小舟 `dinghy` です。二人乗りのガフスループには、一本のマスト、四角い主帆と三角の前帆、舵柄の両側に腰掛けを兼ねた物入れがあります。

```ts
const sailing = boat({kind: "sail", rig: "gaff", sailLength: 9.4, paint: "blue"});
const moored = boat({kind: "sail", rig: "gaff-furled", sailLength: 9.4, paint: "blue"});
```

`sailLength` は船体長（8.8〜10.4 m、標準9.4 m）で、船首から突き出す棒は含みません。+Z が船首で、竜骨を高さ0とし、`draught` が水面、`spots.deck` が甲板中央の平らな範囲、`seats` が二人の腰掛けの位置です。帆を畳んでもこの位置は変わりません。[本編での配置例](../works/lost-day/sloop.json)と[寸法の計算](../src/algorithms/boat/gaff.ts)。

圧縮GLBと各方向からの確認画は `bun scripts/thing.ts boat --kind=sail --rig=gaff --paint=blue` で作れます。停泊時は `--rig=gaff-furled` に替えます。

## 北欧の横帆船

横帆を一本の帆柱に掛け、右舷の船尾に舵を付けた船です。[寸法と曲線](../src/algorithms/boat/norse.ts)を共用し、船型に合わせて[外板・甲板・帆装](../src/things/kit/norse.ts)を組みます。+Z が船首で、竜骨の底が高さ0です。水面を高さ0にするときは、船を `draught` だけ下げます。

| 船型 | 標準の船体長 × 幅 | 喫水 | 帆の目安 | 人や荷物を置く位置 |
| --- | --- | --- | --- | --- |
| 外洋貨物船 `knarr` | 15.84 × 4.8 m | 1 m | 90 m² | `spots.deck` は前甲板、`spots.aft` は後甲板、`spots.hold` は中央の船倉内で帆柱を避けた場所 |
| 戦船 `longship` | 17.3 × 2.5 m | 0.6 m | 46 m² | `oars: "out"` のときは `seats` に船尾から13列、各列に右舷・左舷の順で2人分。櫂を腰掛けに載せる `"stowed"` では空配列 |

寸法はヴァイキング船博物館の[スクルデレウ1号](https://www.vikingeskibsmuseet.dk/besoeg/udstillinger/de-fem-vikingeskibe/skuldelev-1-havskibet)と[5号](https://www.vikingeskibsmuseet.dk/besoeg/udstillinger/de-fem-vikingeskibe/skuldelev-5-det-lille-langskib)を参考にしました。帆の縞や盾の配色は作品用です。[レイフの航海](../works/vinland/ship.json)では、貨物船の帆、帆桁、綱を一緒に上げ下げします。

```ts
const cargo = boat({ kind: "sail", rig: "knarr", beamScale: 1.05, cloth: "white" });
const rowing = boat({ kind: "sail", rig: "longship", hoist: 0, oars: "out" });
```

`hullScale` は船体長と喫水、`beamScale` は船幅の倍率です。両方とも標準1、範囲は0.9〜1.15で、帆の寸法も連動します。`hoist` は0で畳み、1で全開です。`cloth` は赤白の縞 `striped`、赤 `red`、白 `white`。船べりの色は `paint` で変えられます。

次のコマンドで圧縮GLBと確認画を `verification-reports/models/things/` に出せます。

```sh
bun scripts/thing.ts boat --kind=sail --rig=knarr
bun scripts/thing.ts boat --kind=sail --rig=longship
bun scripts/thing.ts boat --kind=sail --rig=longship --oars=stowed --hoist=0
```

### 戦船を26人で漕ぐ

[18秒の動作見本](../works/longship/main.json)は `bun run film render works/longship/main.json --cache` で書き出せます。4.5秒からは舷側の手元、9秒からは上空から左右の櫂と航跡を見られます。

[船の組み立て](../works/longship/vessel.json)では、帆を畳んだ戦船の固定の櫂を外し、[北欧の船乗り](../scripts/people/README.md#北欧の船乗り)を座席順に乗せます。[漕ぐ動き](../film/longship.ts)の `const row = longship(hullScale, beamScale).animate(people)` を初めに一度呼びます。毎コマ `row(秒数 / 2.08)` を呼ぶと、26人が姿勢を取り、各自の櫂の向き `direction`、返し角 `feather`、水をかく位置 `blade` が座席順に返ります。船体と同じ倍率を渡し、櫂は各席の支点 `pin` を中心に回します。

## 作品で船を選ぶ

作品の `stages` に次のように置き、各場面の `stage` に `on-deck` または `at-helm` と書きます。

```json
{
  "on-deck": {
    "name": "出港する蒸気船の甲板",
    "like": "ship-deck",
    "values": { "kind": "steamer", "variant": 7, "motion": "underway" }
  },
  "at-helm": {
    "name": "同じ船の船橋",
    "like": "ship-bridge",
    "values": { "kind": "steamer", "variant": 7, "motion": "underway" }
  }
}
```

各寸法は m です。`long` は船尾から船首までの船体の長さで、船首から突き出す斜檣（バウスプリット）を除きます。`wide` は外輪や帆桁を除いた船体の幅、`draught` は竜骨から水面、`freeboard` は水面から中央の主甲板までの高さです。

| 船種 `kind` | 船体長 `long` | 幅 `wide` | 喫水 `draught` | 乾舷 `freeboard` | 見どころ |
| --- | ---: | ---: | ---: | ---: | --- |
| 蒸気船 `steamer` | 72 | 10 | 1.8 | 2.4 | 金縁の扇形の外輪覆い、木造の操舵室、白い柱の回廊、二本煙突と通風筒、両面の機関伝令器 |
| 外洋蒸気船・貨客用 `ocean-steamer` | 135.6 | 15 | 7.2 | 5.7 | 煙突1本、マスト4本、荷役用のデリック、貨物倉口、左右のスクリュー |
| 外洋蒸気船・敷設用 `cable-steamer` | 211 | 25 | 9.1 | 8.55 | 煙突4本、マスト6本、外輪とスクリュー、ケーブル槽3基、船首の引き揚げ機と船尾の繰り出し機 |
| 豪華客船 `liner` | 290 | 36 | 8.5 | 14 | 段状の客室と曲面のバルコニー、救命艇、プール、後ろに傾いた煙突 |
| タンカー `tanker` | 250 | 44 | 9 | 16.5 | 軽荷時の赤い船底、球状船首、船尾の船橋、配管と弁、ホースを扱う黄色いクレーン2基 |
| イオー・ジマ級ヘリコプター揚陸艦 `iwo-jima` | 180.45 | 25.6 | 8.23 | 14.85 | 全通飛行甲板、右舷の艦橋、舷側の昇降機2基、格納庫、折り畳んだローターの輸送ヘリ4機 |
| 巡洋艦 `cruiser` | 175 | 19 | 6 | 7.9 | 艦橋上の測距儀、前後2基ずつの三連装砲塔、二本煙突、短艇と後部の格子マスト |
| 漁船 `trawler` | 22 | 6 | 2.2 | 1.2 | 船尾の作業甲板と二つの巻き上げ機 |
| バーク `barque` | 27.5 | 7.5 | 3.4 | 1.55 | 前と中央の横帆が各4段、短い後檣の縦帆、斜檣に張る三角帆。測量仕様は搭載艇7隻 |
| キャラック `carrack` | 40 | 12 | 4.45 | 4.89 | 高い船首楼、緑と金の菱形の帯、前と中央の大きな横帆、船尾の三角帆 |
| 戦列艦 `ship-of-the-line` | 61 | 16.6 | 7.25 | 8.39 | 黒と黄土色の舷側に片舷16門ずつの砲列が3段、船首の三角帆3枚、三層の船尾窓 |

外洋蒸気船は[帆装と甲板装備](../src/algorithms/boat/ocean.ts)を共用します。幅は外輪を含まない船体の幅です。『大西洋に落とした電線を拾え』の本船は `{ "kind": "cable-steamer", "variant": 1865 }` で再現できます。1865年のグレート・イースタン号を参考に、甲板の装備や塗装を舞台用に簡略化しています。外洋の2仕様は沈没船にもできますが、海中探索の自動巡回には含みません。

『一人では、間に合わない』は船橋・甲板・外からの舞台に `{ "kind": "iwo-jima", "motion": "underway", "shore": "harbour" }` を使います。[イオー・ジマ級](../src/algorithms/boat/carrier.ts)の幅は船体の幅です。飛行甲板の幅はその1.25倍で、標準寸法では32 mです。昇降機は左舷前方と右舷後方にあります。船橋では艦橋の中心を左右の原点とし、甲板では船体の中心を原点とします。甲板の戸口と手すりの立ち位置は右舷にあります。沈没船にもできますが、海中探索の自動巡回には含みません。

ダーウィンの作品に登場するビーグル号は `{ "kind": "barque", "outfit": "survey", "canvas": "set" }` で再現できます。[バークの船体と帆装](../src/algorithms/boat/barque.ts)は標準仕様（`outfit: "standard"`）と共通です。測量仕様は中央に2隻を重ね、後甲板の架台に2隻、船尾寄りの両舷に1隻ずつ、船尾に小艇1隻を吊ります。砲と天窓も加わります。`canvas` で満帆 `set`、縮帆 `reefed`、帆を畳む `furled` を選べます。装備と帆の指定はバークにだけ効きます。

三本マストの帆船は、停泊・航行を切り替えても帆の形を保ちます。船尾の操舵室には芝居用の舵輪と海図台を設けています。沈没時には上部のマスト、横桁、帆と旗を失い、下部のマストと索具の固定具が残ります。

- `kind` を省くと蒸気船です。寸法を省くと選んだ船種の標準値になります。値の検査を通った指定のうち、各標準値から上下15%を超えた寸法はその端へ収め、計画の `told` と舞台の `instead` に残します。
- `paint` は `own`（船種の標準色）、`light`、`dark`、`navy`、`wear` は `new`、`used`（標準）、`old` です。`variant` は 0〜9999 の整数で、初期値は 0 です。
- `motion` は `moored`（停泊、標準）、`underway`（航行）です。船の形や立ち位置は変わりません。
- `shore` は `none`（標準。まわりは海だけ）、`harbour`（両側の330 mほど先に、低い丘と家並みの陸地）です。航行中は、陸地も船尾の方へ流れます。`boat-seat` には出ません。
- `anchor` は `ship-outside` だけの値で、`housed`（標準。両舷につり下げてある）、`starboard-out`（右舷のいかりを船体から外す）です。いかりを下ろす場面で、小道具の `bower` と合わせて使います。

| 舞台 | 立ち位置と芝居 | `wide`・`medium`・`above` 以外の見る位置 |
| --- | --- | --- |
| `ship-deck` | 戸口 `deck-door` と `deck-door-beside`、通路 `deck-middle`、手すり `deck-rail` と `deck-rail-beside`。戸口の二人、手すりの二人で手渡しができます | `whole-ship` は海から見た一隻、`by-handrail` は手すり越し |
| `ship-bridge` | 戸口 `bridge-door`、左舷 `bridge-port`、前窓 `bridge-lookout`、舵輪 `bridge-helm`、海図台 `bridge-chart` とその隣 `bridge-chart-beside`（漁船には場所が無く、ありません）。舵輪と海図台、海図台の二人で手渡しができます。海図台の置き場は `chart-table` と、奥の `chart-table-far`。幅が9.4 mを超える船橋には、左舷の後ろに、図の板などを立てる `bridge-open` があり、置いた物は船首を向きます。狭いので道を譲る動作は拍を分けます | `over-helm` は舵輪越しの船首、`across-chart` は海図台越しの人（幅が9.4 mを超える船橋だけ）、`chart-detail` は海図の手元 |
| `ship-outside` | 海の上の船全体。人は立てません（立ち位置の `in-the-water` は形だけです）。物は `before-the-bow`（船首のすぐ先の海）、`under-the-anchor`（右舷のいかりの下）、`alongside`（右舷の横）に置きます。場面は `"seen": "by-rule"` にして、`{ "do": "shot", "shot": "wide", "how": "push-in" }` のように撮ります | `off-the-stem` は船首の前の低い所から、`way-ahead` は船の後ろの高い所から見た船と行く手、`over-the-bow` は船橋から甲板越しに見た船首の先、`past-the-bow` はその寄り、`off-the-bow` は船橋の右端から見た船首の右の海、`hawse` は右舷のいかり、`quay` は右舷の桟橋の上から |
| `boat-seat` | 船尾の `boat-aft` から `aft-seat` に、船首の `boat-fore` から `fore-seat` に座ります。座板をまたぐ歩行はありません | `past-thwart` は向かいの座板越し |

`boat-seat` は場面の `stage` に直接書きます。たとえば `boat-aft` にいる人を最初から座らせるには、最初の拍に `{ "id": "seated", "do": "sit", "who": "haru", "on": "aft-seat", "already": true }` と書きます。水辺で無人の舟を流す場合は従来どおり `boat` と `drift` を使えます。小舟7種の座板、屋根、船外機を含む寸法は[小舟の計算](../src/algorithms/boat/small.ts)を参照します。

`ship-outside` には、実物大の小道具を合わせます。どれもイオー・ジマ級の標準寸法に合わせてあり、足もとが水面の1 m下になります。

| 小道具 | 置き場所 | 動き |
| --- | --- | --- |
| 帆を張ったヨット `sloop`（長さ10 m） | `before-the-bow` | `comeOpen` で動く。`nears` は左舷から近づき、`hides` は船首のすぐ先を通って帆の先だけが見え、`comes` は右舷へ出てくる |
| いかり `bower` | `under-the-anchor`（舞台の `anchor` は `starboard-out`） | `comeOpen` の0.5秒後に落ち始め、1.8秒で水に入る。鎖が残る |
| 桟橋 `longpier`（長さ208 m） | `alongside` | 動かない。岸へ渡る橋と、船をつなぐ綱も付いている |

## 潜水艦の外観

船種から「旧式潜水艦（Uボート風）」または「現代潜水艦（海自風）」を選びます。「潜航中」と「艦体全景」では、船の全景と同じ操作で艦底まで回り込めます。航行を選んで再生するとスクリューが回ります。「海底の沈没船」では3姿勢と破断位置を選べます。両艦とも外観用で、芝居用の船橋や艦内はありません。

| 船型 | 全長 | 艦体の幅 | 喫水 | 外観 |
| --- | ---: | ---: | ---: | --- |
| `u-boat` | 67 m | 6.2 m | 4.67 m | 反った艦首、両舷のタンク、排水孔、後部の見張り台、張り線、2軸 |
| `modern-sub` | 84 m | 9.1 m | 8.5 m | 丸い艦首、黒い外板、艦橋の横舵、X字の尾舵、1軸 |

[潜水艦の計画](../src/algorithms/boat/submarine.ts)は `submarine({ kind: "u-boat" }, 0)` の形で作ります。`long` と `wide` はそれぞれ標準値の±15%で、幅に合わせて高さと喫水も変わります。横舵は幅に含みません。現代型は種によって外板の色むらが変わります。どちらも既存の `shaped`、`wrecked`、`assembled` に計画を渡せます。

通常版と中央破断版に加えて、標準寸法の全景を `<kind>-web.glb` に書き出します。この軽量版は meshopt 復号が必要です。左右で共用する艦体、潜望鏡類、回転軸ごとのスクリューを収めています。通常版と軽量版の[容量と比較結果](../spec/.archived/submarines-2026-12-28.md)を参照してください。

## 沈没船の共通規格

海中探索の戦艦・駆逐艦・輸送船・木造帆船、舞台の11船型、潜水艦2種で[沈没船の計画 `WreckPlan`](../src/algorithms/boat/wreck.ts)を共用します。[海中探索](themes.md#海中探索)の自動巡回では、一巡に帆船3種から1隻、鋼鉄船10種から1隻を訪ねます。潜航中の旧式・現代型潜水艦とも各1回すれ違います。従来の木造帆船は骨組みを残し、一体で海底に置きます。

- `version` は 1 です。`hull` は元の船種・種・材質（`wood` または `steel`）・船体長・幅・深さです。単位は m とラジアンで、船首が +Z、上が +Y です。
- `pose` が `upright`（直立）と `side`（横倒し）なら船体は一体で、`cut` は `null` です。`broken`（破断）なら `cut` を境に船尾と船首に分け、境界上の装備は船首側にだけ残します。`lost` は失った部位を記録します。
- `sections` は各片の元の区間 `from`・`to`、基準点 `pivot`、移動先 `at`、傾き `yaw`・`roll`・`pitch` を持ちます。船尾を 0、船首を 1 とし、船体中央から `pivot` m の点を `at` に合わせます。

舞台の11船型と潜水艦2種は、健在時と同じ船体と装備から作ります。標準の書き出しは中央で破断した一隻分です。GLB の `scene.extras.wreck` に計画を収め、同じ内容に元の計画のファイル名 `plan` を足して `<kind>-wreck.json` に保存します。GLB には形状と頂点色を収めます。海底や、錆・腐食・付着物の細かな模様を描くシェーダーは含みません。

[書き出し](../scripts/ship/export.ts)の `assembled(plan, { pose: "side" })` で横倒し、`assembled(plan, { pose: "broken", cut: 0.43, lost: ["bridge"] })` で船尾から43%の位置で破断し船橋を失った船を作れます。

[海中探索での船選び](../src/themes/submarine/fleet.ts)は、船の寸法と傾きから海底の広さと航路を決めます。[海底に置く船](../src/themes/submarine/sights-model.ts)は破断後の各片に付着物を載せます。[航行する潜水艦](../src/themes/submarine/transit.ts)は健在時の外形を使い、時刻から船体の位置とスクリューの角度を決めます。どちらも書き出した船体の GLB は読みません。

## 作り手向け

- [船の標準寸法と配置](../src/algorithms/boat/ship.ts)の `planned({ kind: "liner" }, 7)` で計画を作ります。長さ方向は船首が +Z、高さは +Y、竜骨の底が 0。水上の場面では喫水を一度引きます。[外形](../src/algorithms/boat/shaped.ts)の `shaped(plan)` と[舞台](../src/stages/ship/plan.ts)が同じ配置を使います。
- `broken(plan, 0.5, ["bridge"])` は船の真ん中で切り、船橋とそれに付いた装備を取り除いた二片を返します。切る位置は船尾 0、船首 1 のうち 0.1 より大きく 0.9 より小さい値です。元の計画は残ります。[書き出し](../scripts/ship/export.ts)の `assembled(plan, cut, lost)` でも同じ指定が使えます。
- 装備は[原型](../src/algorithms/boat/originals.ts)と[軸・取り付け位置](../src/algorithms/boat/equipment.ts)から作ります。同じ描画環境で使う同種の装備は、台座と回転部の形状をそれぞれ共有します。回転角は一つずつ変えられます。最後に使っていた船を片付けると形状も解放します。
- [船の試験](../test/ships.test.ts)では、[旧版と照合した](../spec/.archived/ship-parametric-fittings-2026-12-28.md)装備7点の形状、色、可動部を検査します。装備を変更したときは、形状と動きを確認してから該当する装備のチェック値を更新します。
- [荷船](../src/algorithms/boat/barge.ts)の寸法は運河の船体と反射で、[既存の沈没船](../src/algorithms/boat/wreck.ts)の断面は潜水時の船体、通過経路、付着物で共用します。模型を使った説明や専用の動作がある小道具もそのまま使えます。
- 確認は `bun run verify test/ships.test.ts test/submarines.test.ts test/submarine-sea.test.ts` で行えます。[船の設計と検証記録](../spec/.archived/parametric-ships-2026-12-27.md)、[外洋蒸気船の記録](../spec/.archived/ocean-steamer-2026-12-28.md)、[バークの記録](../spec/.archived/survey-barque-2026-12-28.md)と[イオー・ジマ級の記録](../spec/.archived/iwo-jima-2026-12-28.md)を参照してください。
