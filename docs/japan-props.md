# 弥生から室町の小道具を台本で使う

[調査表](../spec/.archived/japan-period-props-2027-01-02.md)の40組を、共通の小道具20種類にまとめました。13種類を新しく登録し、弓・槍・農具・鞘・腰掛け・首飾り・馬の7種類には選択肢を増やしました。作品や役名に依存せず、同じ設定を別の場面でも使えます。[日本の歴史衣装](../catalog/people/worlds/japan-periods.md)と組み合わせるときも、人物名を小道具に指定する必要はありません。

## 名前や場面から探す

名前が分かるときは全文検索、形や使い方から探すときはベクトル検索が使えます。[検索索引の準備と更新](catalog.md)も参照してください。

```sh
bun scripts/search.ts text "六壬式盤" --limit 3
bun scripts/search.ts vector "戦場で地面に立てる板の盾" --limit 3
```

盾の例では [`props/shitsurai`](../catalog/props/shitsurai.md) の表にある `kaidate` が掻盾です。台本の `props` に次の1件を加え、場面の `begins.at` で `shield` の置き場を指定します。片手で構える盾には [`props/shield`](../catalog/props/shield.md) が使えます。

```json
{"id":"shield","name":"掻盾","prop":"shitsurai","values":{"kind":"kaidate"}}
```

## 選び方

表のリンク先に、持ち方や置き場を含む台本があります。下は清少納言の檜扇を紙扇に替えるときの `props` の1件です。同じ台本で別の人に持たせる場合も、この部分は共通です。

```json
{"id":"item","name":"紙扇","prop":"hiogi","values":{"kind":"paper","open":0.65,"trim":"cotton-blue"}}
```

- `kind` の候補は一つ選びます。表中の `=` は設定例の略記です。数値は JSON では数として書きます。＋で結んだ品は別々の小道具として登録します。
- 手に持つ物は人と同じ場所に置いて `pickUp` で拾えます。箙・太刀・能面は `begins.at` で人物の ID を置き場にします。太刀と箙は左右に同時に着けられます。首飾りは `pendant` を使います。
- 光源氏や紫式部には扇と文、清少納言には御簾、安倍晴明には机の上の式盤と人形、北条政子には数珠を組み合わせられます。旗と陣幕は `crest`（梅・二つ引・四つ菱）と `trim`（差し色）をそろえると同じ陣を示せます。史実の所持品や紋の復元ではありません。
- 扇・御簾・屏風の `open`、巻物の `open` と `read` は0〜1、式盤の `angle` は0〜360度。配置時に姿を決めます。開閉や回転の途中を見せる専用動作、演奏・発音・抜刀・騎乗、箙から矢を抜いて減らす動作は含みません。文書や暦の墨書は模様です。

## 弥生

| 番号 | 小道具 | 方式 | 台本の部品と指定例 |
| --- | --- | --- | --- |
| 01 | 弥生土器の壺・甕・高坏 | パラメトリック | [`utsuwa`](../catalog/props/utsuwa.md) `kind` は `tsubo`・`kame`・`takatsuki` |
| 02 | 石包丁 | GLB | [`ishibocho`](../catalog/props/ishibocho.md) |
| 03 | 木鍬・木鋤 | パラメトリック | [`shovel`](../catalog/props/shovel.md)　`blade=kuwa/suki` |
| 04 | 木臼・竪杵 | パラメトリック | [`utsuwa`](../catalog/props/utsuwa.md) `kind` は `usu` ＋ [`tategine`](../catalog/props/tategine.md) |
| 05 | 銅鐸 | GLB | [`dotaku`](../catalog/props/dotaku.md) |
| 06 | 手渡せる勾玉・管玉の首飾り | パラメトリック | [`pendant`](../catalog/props/pendant.md)　`kind=tube` `pendant=magatama` `gem=emerald` `pendantSize=0.028` |
| 07 | 摘み取った稲穂の束・籠の中身 | アルゴリズム | [`ine`](../catalog/props/ine.md) `kind` は `rice`・`basket`　`count=22` |

## 飛鳥

| 番号 | 小道具 | 方式 | 台本の部品と指定例 |
| --- | --- | --- | --- |
| 08 | 笏（しゃく） | パラメトリック | [`saho`](../catalog/props/saho.md) `kind` は `shaku` |
| 09 | 木簡・荷札 | パラメトリック | [`courtpage`](../catalog/props/courtpage.md) `kind` は `mokkan` |
| 10 | 柄香炉 | パラメトリック | [`saho`](../catalog/props/saho.md) `kind` は `egoro` |
| 11 | 経巻・絵巻・文書の巻子 | アルゴリズム | [`courtpage`](../catalog/props/courtpage.md) `kind` は `sutra`・`emaki`　`open=0.8` `read=0.3` |

## 平安

| 番号 | 小道具 | 方式 | 台本の部品と指定例 |
| --- | --- | --- | --- |
| 12 | 檜扇（ひおうぎ）・扇 | アルゴリズム | [`hiogi`](../catalog/props/hiogi.md) `kind` は `cypress`・`paper`　`open=0.85` |
| 13 | 几帳（きちょう） | パラメトリック | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `kicho`　`panels=4` |
| 14 | 巻き上げる御簾（みす） | アルゴリズム | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `misu`　`open=0.6` |
| 15 | 片面に絵を載せる屏風 | パラメトリック | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `byobu`　`panels=6` |
| 16 | 油皿を載せる灯台 | パラメトリック | [`courtdesk`](../catalog/props/courtdesk.md) `kind` は `todai` |
| 17 | 色付きの料紙・折り文・枝に結んだ文 | パラメトリック | [`courtpage`](../catalog/props/courtpage.md) `kind` は `branch`・`folded`・`poem` |
| 18 | 硯箱・水滴・筆置き | パラメトリック | [`courtdesk`](../catalog/props/courtdesk.md) `kind` は `suzuribako` |
| 19 | 陰陽師の六壬式盤（りくじんしきばん） | パラメトリック | [`courtdesk`](../catalog/props/courtdesk.md) `kind` は `shikiban`　`angle=110` |
| 20 | 祓いの人形（ひとがた）・呪符 | パラメトリック | [`courtpage`](../catalog/props/courtpage.md) `kind` は `hitogata`・`charm` |
| 21 | 具注暦（ぐちゅうれき） | パラメトリック | [`courtpage`](../catalog/props/courtpage.md) `kind` は `calendar` |
| 22 | 楽琵琶と撥 | GLB | [`biwa`](../catalog/props/biwa.md) ＋ [`saho`](../catalog/props/saho.md) `kind` は `bachi` |
| 23 | 箏と琴柱 | パラメトリック | [`courtdesk`](../catalog/props/courtdesk.md) `kind` は `koto` |

## 平安末・鎌倉・南北朝

| 番号 | 小道具 | 方式 | 台本の部品と指定例 |
| --- | --- | --- | --- |
| 24 | 佩く太刀・帯取 | パラメトリック | [`scabbard`](../catalog/props/scabbard.md)　`blade=tachi` |
| 25 | 長い和弓 | アルゴリズム | [`bow`](../catalog/props/bow.md)　`like=yumi` `long=2.2` |
| 26 | 箙（えびら）・予備の矢 | パラメトリック | [`ebira`](../catalog/props/ebira.md)　`arrows=10` |
| 27 | 薙刀 | パラメトリック | [`spear`](../catalog/props/spear.md)　`blade=naginata` |
| 28 | 和鞍・鐙・胸懸・手綱 | アルゴリズム | [`horse`](../catalog/props/horse.md)　`tack=wagura` |
| 29 | 房付きの数珠 | パラメトリック | [`saho`](../catalog/props/saho.md) `kind` は `juzu` |
| 30 | 下文・書状・起請文 | パラメトリック | [`courtpage`](../catalog/props/courtpage.md) `kind` は `order`・`oath` |
| 31 | 据え置きの掻盾（かいだて） | パラメトリック | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `kaidate` |
| 32 | 旗竿に掲げる長旗・旗印 | パラメトリック | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `hata`　`crest=bars` |
| 33 | 神事の幣・祓いの串 | パラメトリック | [`saho`](../catalog/props/saho.md) `kind` は `gohei` |

## 室町

| 番号 | 小道具 | 方式 | 台本の部品と指定例 |
| --- | --- | --- | --- |
| 34 | 紋入りの陣幕 | パラメトリック | [`shitsurai`](../catalog/props/shitsurai.md) `kind` は `jinmaku`　`crest=diamonds` |
| 35 | 折り畳みの床几 | パラメトリック | [`stool`](../catalog/props/stool.md)　`seat=shogi` |
| 36 | 能面 | GLB | [`nohmask`](../catalog/props/nohmask.md) |
| 37 | 小鼓・大鼓 | パラメトリック | [`utsuwa`](../catalog/props/utsuwa.md) `kind` は `kotsuzumi`・`otsuzumi` |
| 38 | 茶碗・茶筅・茶杓・茶入・柄杓 | パラメトリック | [`utsuwa`](../catalog/props/utsuwa.md) `kind` は `chawan`・`chaire` ＋ [`saho`](../catalog/props/saho.md) `kind` は `chasen`・`chashaku`・`hishaku` |
| 39 | 穴あき銭を通した銭差し | アルゴリズム | [`ine`](../catalog/props/ine.md) `kind` は `cash`　`count=30` `sag=0.5` |
| 40 | 脚付きの膳・漆椀・蓋 | パラメトリック | [`utsuwa`](../catalog/props/utsuwa.md) `kind` は `zen`・`wan`。椀は `cover=off` で蓋を外す |

## 部品を再利用する場合

固定形の石包丁・銅鐸・楽琵琶・能面を含め、新しい13種類は [物を作る関数](things.md) としても使えます。標準形の圧縮GLBは `models/things/` にあり、表示には meshopt が必要です。台本では指定値から組み立てるため、GLBをコピーする必要はありません。

扇の骨、御簾の巻き上げ、巻物の軸径、稲穂と銭の並び、茶筅と茶杓の形は [共通の計算](../src/algorithms/japan-tools/index.ts) にあります。茶筅と茶杓の曲線は和室でも使います。和弓は既存の弦と矢の動作、和鞍は馬体の寸法に合わせる計算を使います。
