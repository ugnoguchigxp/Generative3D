# 説明文を書く間に見つかった不具合の一覧

2026-12-30。モデルの説明文（`catalog/`）を書くために627点を撮って見た間に、気づいた見た目と動きの不具合。直す物を選ぶための一覧。`[x]` は、直したか、不具合ではないと分かった物。

2026-12-31。机の脚、寝台と衣装、ベストの肩を修正した。修正を確認した場面と残る指摘を各番号に記録して、この一覧を保存した。

- 番号で選べる。直したら `[x]` にし、説明文の `今の不具合` の行も消す。
- 「見る所」は `verification-reports/film/` の中のフォルダと秒。同じ番号の絵を `verification-reports/model-faults-2026-12-30/index.html` に並べた。印を付けて番号を写せる。試写記録もそのフォルダにある。この絵は git に載らない（`KEEP.md` がある間は掃除で消えない）。
- ★ は、書き手の報告のほかに、もう一度絵かコードを見て確かめた物。無印は、書き手1人の報告だけ。
- 見つけた時の状態なので、別の作業で直っている物が混じることがある。

## 直す人へ

- **済んだ物**　A〜E・G と魔法は 2026-12-31 に直した。直し切れなかった物は `[ ]` のままで、行の終わりの「残る」に訳を書いた。
- **A1 は、登録の側で3点だけ直した。** 裏のある物のうち、物を狙うカットで正面を決める `straight` がまだ無かった16点を見た。付けて良くなったのは `photo`・`portrait`・`wordmark`。`bookcase`・`labshelf`・`motorsketch`・`gears`・`launchscreen` は、付けると、前に立つ人が物を隠した（今のカメラは人をよけるので、部屋の中なら表が写る）。`bridges` は、正面だった完成作品のカットが斜めになった。この6点と壁の棚3点（`bookwall`・`clothwall`・`mapwall`）には付けていない。広場のように向きのずれる場所で使うときは、`from` に `back` か `side` を書く。
- **F と H は直さなくてよい。** 撮り方で避けられる物と、わざとかもしれない物。
- **絵を見て決める。** 直す前の絵は `verification-reports/model-faults-2026-12-30/pictures/<番号>-1.webp` にある。`verification-reports/film/` の元の絵は掃除で消えたので、`bun scripts/notes.ts <名前> --look` が作る台本を `bun scripts/notes.ts --draw <台本>` で描き直し、直す前と並べて比べる。
- **直した後**　説明文（`catalog/`）の `今の不具合` の行を消し、`bun scripts/notes.ts <名前>` の言う「確かめた版」に替え、`bun scripts/notes/register.ts <説明文>` で検索に登録し直す。この一覧の番号を `[x]` にする。
- Blender で作る小道具（`scripts/stage-props/`）は `bun scripts/stage-props/make.ts <名前>` で作り直す。関数で作る物は `src/things/`、動きは `src/play/` にある。
- 物の `version` を上げるときは、使っている台本が落ちないかを確かめる（[版](../../docs/play.md#版)）。
- 番号は変えない。新しく見つかった物は、列挙を続けている別のセッションが、各節の終わりに足す。

## A. 1か所直すと、多くの物に効く

- [x] **A1** ★（3点を直し、残りは上の理由で付けない） カメラの「正面」が、物の裏や横になる。手に持っていない物を1つだけ撮るとき、正面を物の向きからではなく、いつも同じ方角（+Z）から決めている（`src/play/film.ts` の `shot`）。48の舞台のうち25、401の立ち位置のうち93で起きる。`stone-square` は全部、`kitchen` は7つのうち5つ、`room` は6つのうち2つ（机の上など）。**直すと、済んだエピソードで、その場所の物だけを撮るカットの絵が変わる。** 見る所: `props-gears/1798629453528` 3.8秒（机の歯車を正面で撮ったのに、台の裏板が写る）
- [x] **A2** ★ 机に置いた電話3種（`rotary-phone`・`red-payphone`・`payphone`）の表が、正面からの寄りでも斜めか横を向く。A1 と同じ原因で、3種に `straight` を付けた。見る所: `props-rotary-phone` 4.0秒
- [x] **A3** ★ 作品（`works/`）に置いた物の、重ねた色と床の柄が出なかった。`film/counting/kit.ts` の `built` が `washes` と `laid` を使うようにした（`baked` は重ねた色だけ）。色か柄を持つのは `computer`・`laptop`・`monitor`・`bigscreen`・`logo`・`flatbread`・`floor`。今ある作品の絵は変わらない（`vinland` の画面は図で、重ねた色を持たない）
- [x] **A4** ★ 歩く人や話す人を追うカメラが、壁の中や部屋の外へ出て、画面が壁だけになる。見る所: `stages-ship-bridge-look` 18.8秒、`stages-station-hall-ex/1798627576848` 7.2秒、`props-handcandle-ex` 9.8秒、`review-f-chair-carry` 7.6秒、`props-tablechart-there/1798631356362` 13.8秒 **直した。** 追うカメラは、壁の手前で止まり、画角を広げて人の大きさを保つ（`src/play/within.ts` の `stopped`、`src/player/framing.ts`）。船橋と駅の広間に、カメラが動ける範囲を書いた。改札の先の人は、外から撮る。
- [x] **A5** ★ 大きな物の接写で、カメラが物の中に入るか、地面だけを写す。見る所: `props-rocketbody-there` 12.7秒、`props-rocketapart-look` 8.8秒 **直した。** 中身の詰まった大きな物に `solid` を書き、カメラをその外に置く（`src/play/registered.ts` の `room`）。真上から撮るときも、物の上に出る。
- [x] **A6** ★ 手に持つと、物が手に隠れてほとんど見えない（`first-iphone`・`smartphone`・`handbell`・`carrot`）。→ 電話2種は両手で持つ所を下げ、鐘は片手で柄を握る形にした。にんじんは変えていない（太い端を握るのは自然で、相手に差し出す組みは横から撮れば見える。説明文に書いてある）。見る所: `props-first-iphone` 4.5秒、`props-handbell` 0.6秒、`props-carrot-ex` 5.0秒
- [x] **A7** ★ びんを片手で提げると、横倒しになる（`lakephial`・`vinegarphial`）。→ 横から首を握る持ち方を足した（`src/props/modelled/plans.ts` の `held.into`）。立てたまま提げ、掲げ、机から取れる。見る所: `props-vinegarphial-ex/1798617816718` 0.6秒、`props-lakephial/1798618467510` 6.3秒
- [x] **A8** ★ 表のある物を人に渡すと、表が受け取った人の側を向き、前から撮ると裏になる（`logo`・`wordmark`）。見る所: `props-logo-carry` 4.6秒、`props-wordmark-give` 4.1秒 **仕様。** 物の表は、置いた人の方を向く決まり（`docs/play.md`）。前から見せるときは、見せたい側にいる人に渡さず、置くか掲げる。
- [x] **A9** ★ スカートの人が座るか浮くと、裾が丸い包みや固い筒のように膨らむ。見る所: `props-settle` 1.4秒、`props-toilet-ex/1798613118015` 5.9秒、`liftwall-float/1798611924389` 2.3秒 **直した。** 裾の横と前の布を、座るときは腿へ下ろし、浮くときは膝から下へ垂らす（`scripts/play/acting/legs.ts`、裾の骨4本を `scripts/people/rig.ts` に足した）。
- [x] **A10** ★ 首飾りを床に置くと、寝ずに輪が立ったまま浮く（`pendant`・`necklace`）。見る所: `props-pendant-there` 11.3秒、`props-necklace-there` 11.3秒 **直した。** 床では寝かせて置く。`pendant` は版2、`necklace` は版3。
- [x] **A11** ★ `look` で後ろの人を見た後に歩かせると、歩く間も相手を見続け、先を歩く人の首が後ろへ反る。見る所: `stages-bamboo-path/1798629762864` 28.3秒 **直した。** 真後ろにある物は、首だけで追わず、体の向きのほうを見る（`scripts/play/acting/gaze.ts`）。
- [x] **A12** ★ 物の下の丸い影が、物からずれた所に出る（`showbench` の倒れた後、`smithanvil`、`sketchbook`）。動く前と終わった後に、姿が無いのに影だけが出る物もある（`leakingcup`）。原因は調べていない。見る所: `props-showbench-there` 5.2秒、`props-smithanvil-there` 3.3秒、`props-sketchbook-there` 3.3秒、`props-leakingcup-does` 39.1秒 **直した。** 影を、そのとき見えている形に合わせる（`src/player/footing.ts`）。
- [ ] **A13** ★ ガラスの器を後ろから撮ると、不透明な灰色になり中が見えない（`leafwater`・`periwinkles`・`threejars`・`mintglasses`。`solecup` は B9）。透明な材質を使わず、奥の半分だけを不透明な面で作っているため（`scripts/stage-props/weighed.py` の `bell` と `behind`）。わざとの作り方で、表から撮る分には中が見える。見る所: `props-leafwater-look` 6.3秒、`props-periwinkles-look` 6.3秒、`props-threejars-look` 6.3秒、`props-mintglasses-look` 6.3秒
- [x] **A14** ★ 人を追うカメラが、間に立つ別の人の体の中を通り、約1秒、画面が真っ暗になる。 見る所: `t-thor-the-bride/1798650298183-6AjDua` 78.8秒 **直した。** 追うカメラの通り道に立つ人を避けるようにした（`src/player/framing.ts`）。

## B. 物の形や色が崩れて見える

- [x] **B1** ★ `props/deskclock` 文字盤の「12」が、1と2の重なった1文字に崩れる。見る所: `deskclock-ex-way1/1798622090652` 4.5秒 **直した。**
- [x] **B2** ★ `things/desklamp` `kind` が `banker` のとき、かさの両端の金具が宙に浮く。見る所: `things-desklamp` 0秒 **直した。**
- [x] **B3** ★ `things/inkstone` 丸い硯の奥の縁に、地面の見える隙間がある。見る所: `things-inkstone-kinds` 3.1秒 **直した。** 墨の角の白い三角は、面取りに出るつやの光。
- [x] **B4** ★ `things/luggagerack` 細い棒が腕に届かず、浮いて見える。見る所: `things-luggagerack` 7.6秒 **直した。**
- [x] **B5** ★ `things/lamppost` `globe` の丸い灯と柱の先に、4 cm の透き間がある（柱の上端は高さ−0.42 m、灯の下端は−0.38 m）。撮った絵は残っていない **直した。**
- [x] **B6** ★ `stages/boat-seat` 真上から見ると、船首近くの床に穴が開き、水が見える。舟の先に白いもやも出る。見る所: `stages-boat-seat-look` 6.3秒 **直した。** 水面のくり抜きを船首まで伸ばし、下に水の板を敷いた（`src/stages/ship/index.ts`）。白いもやは、水に映った雲。
- [x] **B7** ★ `props/pinholebox` 箱の外側の面に穴が無く、光の棒が面に突き当たって見える。見る所: `props-pinholebox-rod` 3.3秒 **直した。**
- [x] **B8** ★ `props/witnessglass` 酢が広がった後、丸い膜が黒い板からはみ出す。見る所: `props-witnessglass-does` 64秒 **直した。**
- [x] **B9** ★ `props/solecup` 後ろや斜め後ろから、透明なカップが濃い灰色の筒に見える。見る所: `props-solecup-look` 3.8秒 **直した。**
- [x] **B10** ★ `props/chopsticks` 水に浮いた箸に寄ると、まわりに白い輪が出る。見る所: `props-chopsticks-there` 8.8秒 **直した。**
- [x] **B11** ★ `props/glasses`・`props/sunglasses` 斜めから寄ると、奥のレンズが頬の外へはみ出して浮く。見る所: `props-glasses` 14秒、`props-sunglasses` 0.6秒 **直した。** 物の前面を顔に沿って曲げ、掛ける位置は、縁が顔に入らない所まで目に近づけた（`scripts/people/worn-eyes.ts`）。
- [x] **B12** ★ `props/pistol` `revolver` で、袖から銃へ細い線が出る。見る所: `props-pistol-way1` 4.8秒 **不具合ではない。** 銃を外しても同じ所に出る、手の輪郭線だった。
- [x] **B13** ★ `props/comb` 髪にさすと、頭のてっぺんに立ち、小さな帽子に見える。見る所: `props-comb` 11.3秒 **直した。** 小さくして、額の横の髪に寝かせ、歯が見えるようにした（`scripts/people/worn-hair.ts`）。
- [x] **B14** ★ `props/oxygenrows` 銀の玉が白い札に紛れる。「Mg」の M が小さいと崩れる。見る所: `props-oxygenrows-does` 63.3秒 **直した。**
- [x] **B15** ★ `props/oillamp`・`props/handlamp` `oillamp` の火が周りを照らさない。`handlamp` は炎が二重に見えるという報告（未確認）。見る所: `props-oillamp` 3.1秒 **直した。** `oillamp` は、火がゆれはじめると、そばの人と小道具を照らす（部屋の壁と机は、この光を受け取らない描き方なので照らされない）。`handlamp` の炎は1つにした。
- [ ] **B16** ★ `props/dish-towel` 手に持つと固い札に見える。`props/laundry` は寄るとつるつるの塊に見えるという報告（未確認）。見る所: `props-dish-towel-table` 9.8秒 **残る。** ふきんは3度試して、持つとまだ札に見えたので戻した。大きさと容量の決まり（`scripts/household/specs.ts` の厚み13.9 mm、5,700バイト）を広げないと直らない見込み。洗濯物は、しわを足しても良くならず戻した。
- [x] **B17** ★ `props/pepperbowl` 水面の光が、接写では白い小さな棒に見える。見る所: `props-pepperbowl-ex` 4.1秒 **直した。**
- [x] **B18** ★ `props/beestem` 説明はクローバーだが、アザミのように見える。見る所: `props-beestem-there` 11.3秒 **直した。**
- [x] **B19** ★ `props/glasses` `boston` と `round` が、ほぼ同じ形に見える。見る所: `props-glasses-way1` 0.6秒 **直した。**
- [x] **B20** ★ `props/waterjar` ひびの入った値で、もれた水の跡が見分けられない。見る所: `waterjar-high` 6.7秒 **直した。**
- [x] **B21** ★ `props/beaktree` 左端の頭が、板のふちから少しはみ出す。見る所: `props-beaktree-there` 5.2秒 **直した。**
- [x] **B22** ★ `props/nosemask` 床に置くと浮いて見える。見る所: `props-nosemask-there` 11.3秒 **直した。**
- [x] **B23** ★ `props/wreck` 斜めの大きな板が浮き、向こうの人の胸に重なる。見る所: `props-wreck-there` 13.8秒 **直した。**
- [x] **B24** ★ `props/dipvessel` 塊と冠が、支えなしで水槽の上に浮く。`packbolt`・`packglue`・`packhole` の道具も同じ。見る所: `dipvessel-lab` 1.3秒 **直した。**
- [x] **B25** ★ `props/dughole` 石畳に置くと、土の穴が石の上に載って見える。見る所: `props-dughole-look` 15.2秒 **直した。** 穴の値 `ground` を `paving` にすると、はがした敷石が周りに並ぶ。
- [x] **B26** ★ `props/pendulum` 天井の高い部屋では、吊り元の板が宙に浮く。見る所: `props-pendulum-there` 15.2秒 **直した。**
- [x] **B27** ★ `props/scroll` 作品と同じ置き方で上から寄ると、ヘブライ語が縦に並ぶ。見る所: `props-scroll` 3.3秒 **直した。**
- [x] **B28** ★ `props/neck` 石畳の広場で、落ちた頭が切り口に重なり、つながって見える。見る所: `props-neck-look` 15.2秒 **直した。**
- [x] **B29** 衣装 `medieval.noblewoman` 白い頭布が、ベールをかぶせる前からベールに見える **仕様。** この衣装の帽子がもともとベール。外すには `hair: { hat: "none" }` と書く。
- [x] **B30** ★ `props/clothscreen` 表側で、後ろの柱が布を突き抜け、黄色い細いとげに見える。見る所: `props-clothscreen-look` 1.3秒 **直した。**
- [x] **B31** ★ `props/iguanodon` 骨格が棒と球だけの粗い形で、説明にある親指のとげが見分けられない。説明は「人と同じ背丈」だが、高さは1.1 mで人の胸より低い。使っている台本は無い。見る所: `props-iguanodon-does` 6.3秒、`props-iguanodon-there` 13.8秒 **直した。** 背丈は約1.3〜1.9 m にした。
- [x] **B32** ★ `props/goldenbones` 説明は「光を受けて光る金色の粒」だが、つやの無い黄色い小さな粒に見え、骨も太い棒のまま。見る所: `props-goldenbones-there` 11.3秒 **直した。**
- [x] **B33** ★ 人の首に描いた、あごの影の下の縁がぎざぎざになる。ほぼ全員の寄りで見える。影を決める `scripts/people/paint.ts` の `throat_` が、首で滑らかでない座標を使うため。 見る所: `t-bee-map/1798648319537-AN1v6z` 179.8秒、`t-archimedes/1798648319537-3MZHaP` 13.5秒、`t-fourth-launch/1798648846408-qnNLIQ` 60.8秒 **直した。** 影の縁としわを、体つきに合わせて動く首の座標で描くようにした（`scripts/people/paint.ts`）。
- [x] **B34** ★ 立ち襟の前が細く割れ、肌が縦の線に見える。詰め襟・司祭の服・立ち襟のシャツと、`gaslight.lady`（D11 で狭めた残り）。 見る所: `t-two-wards/1798649611140-AGU5Ub` 170.5秒、`t-two-wards/1798649611140-AGU5Ub` 26.9秒、`t-seven-bridges/1798649197993-o0oHP2` 210.5秒 **直した。** 前の両端を同じ場所で合わせた（`scripts/people/wear-collar.ts`）。
- [x] **B35** ★ 強く曲げた長袖のひじに、黒いぎざぎざの線が出る。 見る所: `t-seven-bridges/1798649197993-o0oHP2` 178.1秒、`t-fourth-launch/1798648846408-qnNLIQ` 204.3秒 **直した。** ひじの外側では、曲げると布が2倍に伸びる。そこへ入るひだの線を、細くして消した（`scripts/people/wear-folds.ts` の `offElbow`）。
- [x] **B36** ★ 頭のつむじに、黒い穴が見える。 見る所: `t-mendeleev/1798649109675-q38Moc` 212.7秒、`t-the-bed-that-cannot-move/1798649401263-8sIoRn` 93.0秒、`t-tesla-at-sunset/1798649388660-ds4Vji` 58.1秒 **直した。** 穴ではなく、房の下に敷いた陰の濃い色だった。つむじでは房の色に近づけた（`scripts/people/hair-art.ts`）。
- [x] **B37** ★ まとめ髪のほおの細い毛が、横顔でぎざぎざの太い線になる。 見る所: `t-hairy-patients/1798648969771-zX4Cam` 179.3秒、`xray/1798652297738-tgcJFg` 105.0秒、`xray/1798652297738-tgcJFg` 225.0秒 **直した。** ふくらんだほおに当たる毛を、前ではなく横へよけさせた（`scripts/people/hair-drawn.ts`）。
- [x] **B38** ★ `props/carddesk` `strewn` で、重なったカードの下の字が、上のカードに透ける。 見る所: `t-mendeleev/1798649109675-q38Moc` 82.1秒 **直した。** 机に広げた物のうち、上に重なった札の下にある字は描かない（`src/props/modelled/at-hand.ts`）。
- [x] **B39** 油の灯の炎が、半分だけ白く塗り分けられて、固い物に見える。 見る所: `t-which-light/1798649907046-DQxS7c` 175.7秒 **直した。** 炎を1つの形にし、下の明るい色から上の濃い色へ、3段で移るようにした（`scripts/stage-props/whichlight_acted.py` の `burns`、`whichlight.py` の `flame`）。

## C. 動きがおかしい

- [x] **C1** ★ `props/gears` 台本では歯車が回らない。出来事が「持つ・置く」しか無い（作品からは回せる）。`docs/things.md` は「歯の数の比どおりに回る」と書いている **直した。** 人を指定しない `comeOpen` で回る。
- [x] **C2** ★ `props/spear` 構えと斬り下ろしの後、穂先が後ろ、石突きが前になる。相手が近いと柄が体を抜ける。`socrates` などでも使っている。見る所: `props-spear-ex/1798614087449` 3.5秒、`props-spear-alone` 1.1秒 **直した。** 相手が約0.8 m とすぐ前のときは、穂先が相手のわきを通る。
- [x] **C3** ★ `props/mooneclipse` `comes-back` で、赤い月が一瞬で暗い影の色に変わる。見る所: `props-mooneclipse-does` 47.9秒、`props-mooneclipse-does` 50秒 **直した。**
- [x] **C4** ★ `props/packbolt` 締まる途中で、ボルトが回らずに約0.3 m上へ跳ぶ。見る所: `review-e-bolt-jump` 7.73秒、`review-e-bolt-jump` 7.93秒 **直した。**
- [x] **C5** ★ `props/flatbread` 何度かじっても欠けが同じで、パンが減らない。見る所: `flatbread-eat4/1798615830916` 2.9秒、`flatbread-eat4/1798615830916` 17.3秒 **直した。**
- [x] **C6** ★ `props/horse` 食べる口が手を通り越し、飼い主のひじまで行く。若い馬は手に届かないまま食べる。見る所: `review-f-horse-eat/1798615782356` 9.2秒 **大人の馬は直した。残る:** 子馬は首が手の高さ（約1.27 m）に届かない。 **直した。** 背の低い馬（子馬、`shetland` など）に食べさせる人は、口が手に届くまでしゃがむ（`src/play/creatures.ts` の `feedsAt`、`scripts/play/acting/asking.ts` の `bentToFeed`）。
- [x] **C7** ★ `props/palette` 見せる動きで板が水平になり、色が線にしか見えない。見る所: `props-palette-rei` 4.0秒 **直した。**
- [x] **C8** ★ `props/bracelet` 自分で着け外しする間、右腕の肘から先が胴に埋まる。見る所: `bracelet-ex` 5.7秒 **直した。**
- [x] **C9** ★ `props/ring` 相手の指にはめると、かがんだ2人の頭が重なる。見る所: `props-ring-ex/1798613445815` 9.3秒 **直した。** 受ける人はかがまず、手を前へ差し出す。
- [x] **C10** ★ `props/letter` 見せる途中で、指先が紙を突き抜ける。見る所: `props-letter-ex/1798613926227` 8.4秒 **直した。**
- [x] **C11** ★ `props/backwater` 戻る小枝と白い筋が、消える前に水の板の外へ出る。見る所: `props-backwater-point` 2.9秒 **直した。**
- [x] **C12** ★ `props/barkbeetles` 三匹目が出るはずが一匹しか映らない。虫の色が値で違うという報告もある（未確認）。見る所: `props-barkbeetles-does/1798600549425` 17.2秒 **不具合ではない。** 値 `third` は、二匹を持った後の場面。説明文を直した。
- [x] **C13** `props/sheepflock` 足が動かず、群れが滑って進む。見る所: `review-e-sheepflock` 25.8秒 **直した。**
- [x] **C14** ★ `props/silverbox` 動かす前はふたが無く、中身の見える浅い盆になる。見る所: `props-silverbox-there` 1.3秒 **直した。**
- [x] **C15** ★ `props/ovenloaves` 動かす前、パンが薪の上の宙に浮く。見る所: `props-ovenloaves-does` 15.2秒 **直した。**
- [x] **C16** ★ `props/wreathscale` 合図の前から棒が傾いている。`props/handcandle` は合図の前から炎の大きさが変わるという報告（未確認）。見る所: `props-wreathscale-there` 1.3秒 **直した。** `handcandle` の炎のゆれは、火のついたろうそくとして自然なので残した。
- [x] **C17** ★ `things/curtain` `tied` は、開きが0のときと0より大きいときで布の頂点の数が違うため、0から動かすと落ちる。0.3より閉じると帯が布を横切るという報告もある（未確認） **直した。**
- [x] **C18** ★ 気分 `under`（麻酔の眠り）の人の目が開いたまま。説明書では目を閉じる。原因は見ていない。見る所: `props-airmask-example/1798625804172` 1.7秒 **直した。** もともと笑い顔の人は、まぶたの下がる量が足りなかった。その人のまぶたの高さを測って閉じる（`scripts/play/acting/faces.ts`）。
- [x] **C19** ★ `props/childletter` 手に持つと、向かいの人の側に字の面が向く。説明書は「持つ人の側が字、向かいの側がクレヨンの絵」で、逆になっている。エピソード `falling-together` で使っている（その絵は見ていない）。見る所: `props-childletter/1798633099316` 9.1秒 **直した。**
- [x] **C20** ★ `props/chest` 手渡された箱は後ろ向きのまま置かれ、受け取った人が、ちょうつがいの側からふたを開ける。背の低い人は手が8.6 cm 届かず、ふたが頭に当たる。箱に表ができて `alike` を外した版（`188868ee`）から。`test/acting-handing.test.ts` の「a chest that was handed over…」と、`test/film-regression-motion.test.ts` の同じ場面が落ちている。同じ版で、`src/things/kit/box.ts` の277行目からの関数も486行になり、`test/size.test.ts` の上限400行を超えた。完成作品では使っていない。見る所: `c-chest-given/1798648011924` 11.0秒 **直した。** 手渡された箱は、受け取った人に表が向く。
- [x] **C21** ★ うつむくと、ポニーテールが頭の上へ立つ。 見る所: `t-fourth-launch/1798648846408-qnNLIQ` 30.7秒、`spoonful/1798651885578-RHoXBK` 420.0秒 **直した。** 結び目を頭に寄せ、束の根元の輪を低くした（`scripts/people/hair-tied.ts`）。束は骨に付いて動くので、深くうつむくと根元は少し浮く。

## D. 人や家具にめり込む、重なる

- [x] **D1** ★ 三つ編みの人が下を向くと、髪が胸にめり込み、黒い斑点が残る。見る所: `hand-horn-ex` 2.4秒 **直した。** 胸の前へ垂れる髪と頭巾を、首でなく胸に載せた（`scripts/people/hair-head.ts`）。
- [x] **D2** ★ 真上から撮ると、人の袖に穴が開く。見る所: `review-f-letter-write` 22.8秒 原因: 真上からの撮り方が、紙の上25 cm から上を見せない（`src/player/framing.ts` の `DOWN.clear`）。書く人の袖口が、紙から21〜25 cm に来る。 高さだけを上げると、書く人のあごの切り口が紙の上に出る。 **直した。** 切る高さを42 cmに上げ、切られる頭と髪は描かず、切り口は服の色で埋めた（`src/stages/shade-glsl.ts`）。重ね着の人では、切り口に布の重なりが見える。
- [x] **D3** ★ `props/chair` 布張りの背もたれを、座った人の上着が突き抜ける。見る所: `review-f-chair-places` 2.7秒 原因: 着ぶくれた人の背中は、座ると腰の関節から22 cm 後ろまで来る。布張りの背だけ、座る点を前へ出せば収まる見込み（`src/things/chair.ts`）。 **直した。** 布張りの背のときだけ、座る所を5 cm 前にした。
- [x] **D4** ★ `props/bookcase` 部屋の窓ぎわに置くと、窓枠が棚の裏を抜けて本の間に見える。見る所: `props-bookcase/1798623778921` 2.7秒 **直した。**
- [x] **D5** ★ `props/chair` 部屋の `behind-table` に置くと、机の上に載る。見る所: `review-f-chair-places` 13.4秒 **直した。** 机の外の、だれの場所でもない床に立つ。机をはさんだ椅子には、座れず、手も届かない。
- [ ] **D6** 部屋の机のまわりで、腰掛けや机の脚が服に重なる。**机の脚の貫通は指摘の2場面で修正。** 部屋の机の席と台所の角に近い2席で、座った後に腰掛けを引く距離を32 cmから12 cmにした。台所の端寄りの席では、机の上の物を置く点も手前に寄せた。『空っぽのマスは、水の何倍？』の実験室は現行版の727.28〜728.88秒、『一人分の水』の台所は93.95〜95.09秒で、脚が太ももやズボンを貫かないことを確認した。実験室ではピンセットが皿に届く。『回れ、針金！』の講義場面では、ノートを座る位置の正面に置いて、筆記で深くかがむ姿勢を整えた。終盤ではマクスウェルが開く本も手前に寄せ、開いた表紙に指が届くことを試験と試写で確かめた。確認の絵は試写記録の `d6/faraday-book.webp`。後ろの腰掛けに裾が触れる箇所と、机の物を取るほかの姿勢は確認が残る。
- [x] **D7** ★ `packline`・`ivorygap`・`icebowls`・`studywall`・`fishtub`・`hometray`・`greatpendulum`・`horsering`: 隣の立ち位置（`-beside`）の人が、物に埋まるか板の内側に入る。見る所: `props-packline-there` 3.3秒、`props-ivorygap-there` 1.3秒 **`icebowls` は直した。残る:** ほかは、物の幅を隣の立ち位置が知らないため。説明文に、人の立たせ方を書いた。`bun scripts/play/clashes.ts <作品>` で、体を通り抜ける所は見つかる。 **直した。** 物が場所を占めることを `full` と書けるようにし、隣に立つ人が中に入る台本は、検査が知らせる（`src/play/crowding.ts` の `standsIn`）。`fishtub` は、作品の使い方が正しく、触れるのはスカートの裾だけなので外した。
- [x] **D8** ★ `props/sandroad` 部屋の真ん中に置くと、食卓の端と重なる。見る所: `sandroad-arrive` 13.8秒 **直した。**
- [x] **D9** ★ `props/pooltable` 隣に立つ人の服が台の角に重なり、透けて見える。作品 `game-boy-and-proteins` も同じ立ち位置（作品の絵は見ていない）。見る所: `pooltable-work/1798611781523` 1.6秒 **直した。**
- [x] **D10** ★ `props/hammer` 金床と同じ立ち位置で振ると、台が下半身に重なる。見る所: `hammer-anvil` 3.3秒 **直さない。** 金床を打つのは、`smithanvil` に付いた金づちを `handle` で打つ動き。説明文で案内した。
- [x] **D11** ★ 衣装 `gaslight.lady` の人が首を大きく回すと、高い襟が割れて、首が細い棒のように見える。`ether`・`clever-hans`・`show-me-it-moves`・`seven-bridges`・`carry-the-one` で使っている（その作品で首を大きく回す所があるかは見ていない）。見る所: `stages-stone-bridge-bascule/1798630607764` 11.1秒 **直した。** 首を回したためではなく、立ち襟の前がもともと12 mm 開いていた。根元で合わせた（`scripts/people/wear-collar.ts`）。
- [x] **D12** ★ `props/sickbed` で体格の大きい患者のズボンが右もものこぶや包帯を覆う。**直した。** `lump`・`cut`・`bound` の露出部を手と掛け布の間に置き、座った脚の高さに沿わせた。『動いたのに、痛くなかった？』の患者と、同じ衣装で体格の幅を増した患者で3型ずつ撮り、ズボンに埋もれていたこぶ、赤い線、包帯を確認した。`today` は前回の修正で対応済み。確認の絵は試写記録の `d12/sickbed-fit.webp`。
- [x] **D13** ★ `props/logbook` 船の操縦室の海図台に置くと、台にある巻いた紙がノートに重なる。見る所: `props-logbook/1798631597733` 8.4秒 **直した。**
- [x] **D14** ★ 長い髪の人が深くかがむと、背中の毛先がとげのように立つ。見る所: `c-chest-given/1798648011924` 10.0秒 **直した。** 肩甲骨より下の髪を、胸だけでなく下の背骨にも付けた（`scripts/people/hair-head.ts`）。
- [x] **D15** ★ フードの裏地を内側の布が突き抜け、白い切れ端が出る。 見る所: `t-bee-map/1798648319537-AN1v6z` 179.8秒、`t-bee-map/1798648319537-AN1v6z` 336.2秒 **直した。** フードの布を、胴の布の上に載せた（`scripts/people/wear-collar.ts`）。
- [x] **D16** ★ 羽織の首の横と後ろで、内側の襟が三角の切れ端になって飛び出る。 見る所: `t-circle-and-cross/1798648410030-fNY2qK` 113.2秒、`t-circle-and-cross/1798648410030-fNY2qK` 528.8秒 **直した。** 羽織の中の襟を、肩と後ろで細く薄くした（`scripts/people/wear-crossed.ts`）。
- [x] **D17** シャツにベストを重ねると、腕を後ろに回す姿勢や筆記で肩が浮く。**直した。** 袖ぐりのゆとりを脇の下に残し、肩の縫い目に向けて細くした。『二つの病棟』の門番、『回れ、針金！』の筆記、『夕日と、回る磁石』の聴衆のカットを撮り直し、肩の縁とシャツの重なりを確認した。確認の絵は試写記録の `d17/`。
- [x] **D18** ★ シャツの襟の横で、毛糸のベストの肩に白い切れ端が出る。 見る所: `t-who-remembers-the-speed/1798649938261-heLUMe` 143.9秒 **直した。** 切れ端ではなく、襟ぐりに描いた白い帯が肩で引き伸ばされていた。肩へ細くなる描き方にした（`scripts/people/wear-details.ts`）。
- [x] **D19** ★ 座って `think` をすると、ひじを持つ手が袖に沈み、指が切れ切れになる。 見る所: `t-mendeleev/1798649109675-q38Moc` 212.7秒 **直した。** 手を、上げた腕の袖の外側に置くようにした（`scripts/play/acting/manners.ts` の `cupped`）。
- [x] **D20** ★ 胸の開いたブラウスにネクタイを付けると、結び目が素肌に載る。 見る所: `t-pretending-to-be-human/1798649165868-uNdIW3` 169.2秒 **直した。** ネクタイを付けると、開いた襟も閉じるようにした（`scripts/people/wear-order.ts`）。
- [x] **D21** ★ 大柄な人の長い髪が、厚いマントに沈む。 見る所: `t-thor-the-bride/1798649497422-YsncjH` 17.4秒 立ち姿では布の上に載っている。上を見上げたときに、骨に付いた髪が布へ沈む。体の大きさを上限近くにした人だけに出る。 **直した。** マントの上の髪を、マントと同じ骨に付けた（`scripts/people/hair-head.ts` の `onCloak`）。
- [x] **D22** ★ ベールの端が肩の服を突き抜けて白い切れ端になり、胸飾りの輪が左の肩で浮く。 見る所: `t-thor-the-bride/1798649497422-YsncjH` 365.1秒 **直した。** ベールの下の体を、頭の傾きと位置のずれも入れて求めるようにした（`scripts/people/worn-veil.ts`）。首飾りの腕は、肩に沿って曲がるようにした（`scripts/people/worn-neck.ts`）。
- [x] **D23** ★ 長い弓を下げて持つと横へ伸び、隣に立つ人の服に刺さる。 見る所: `t-the-bed-that-cannot-move/1798650088367-Ci7Op2` 85.0秒 **直した。** 下げた弓は、体に沿って立てて持つ。
- [x] **D24** ★ カーディガンの上に出たシャツの襟に、穴が開いて見える。 見る所: `quantum-cat/1798651715958-DlXryC` 180.0秒、`quantum-cat/1798651715958-DlXryC` 330.0秒 **直した。** 上着の布が襟を突き抜けていた。首の後ろと肩で、襟を布から離した（`scripts/people/wear-collar.ts`）。
- [x] **D25** ★ けがをした腕をつる布が、腕を包まず、胸の前に貼った破れた紙に見える。 見る所: `uphill-boat/1798652038743-z3FONM` 105.0秒 **直した。** 腕を包んで首から下げる布の部品を作った（`film/sling.ts`）。
- [x] **D26** ★ 本を写す人のペンの軸が、手首を突き抜けて甲の側に出る。 見る所: `t-which-light/1798649907046-DQxS7c` 24.5秒 **直した。** 軸を、親指と人差し指の間へ寝かせた（`scripts/stage-props/whichlight_acted.py` の `copybook`）。

## E. 舞台

- [x] **E1** ★ `stages/stone-quay` 左の岸の、水ぎわの壁に白い縦じまが出る。見る所: `stages-stone-quay-look` 11.3秒 **直した。** 岸壁の後ろの地面を、壁の前へ出さない（`src/algorithms/grounds/land.ts` の `FALLS`）。
- [x] **E2** ★ `stages/log-yard` 雪の日、真ん中の踏み固めた所が、灰色の四角い面に見える。見る所: `stages-log-yard` 2.4秒 **直した。** 踏んだ所の縁を広く、不ぞろいにし、色を雪に近づけた（`src/parts/grounds/lying.ts` の `troddenAt`）。
- [x] **E3** ★ `stages/sand-road` 道の筋が砂の色に紛れて見えない。見る所: `stages-sand-road-look` 1.3秒 **直した。** 踏み固めた色と、2本のわだちを描いた（`src/parts/grounds/floor.ts` の `driven`）。
- [x] **E4** ★ 見る場所 `above`（上から）が、地面や雲の大写しだけになる（`twin-islands`・`atoll`・`venice` の広場・`flight`）。見る所: `stages-atoll-look` 6.3秒、`stages-venice-look` 8.8秒、`stages-flight-look` 6.3秒 **直した。** 島の3つの舞台と `venice` は、上から斜めに、島や町が入る所へ移した。`flight` は、飛行機に乗る人を上から見る場所で、見本に何も乗っていないため雲だけになる。変えない。
- [ ] **E5** ★ 値を持たない12の舞台は、台本の `stages` の `like` に書くと「no such stage」で落ちる（`river-bank`・`old-house`・`garden-pond`・`temple-veranda`・`stone-square`・`boat-seat`・`waterfall-basin`・`steam-street`・`kitchen`・`twin-islands`・`atoll`・`lagoon-island`）。場面の `stage` に直接書けば使える。断るのはわざとの作りと見られるが、舞台が無いように読める
- [x] **E6** ★ `stages/room` 見る場所 `medium` で、机の向こうに座る人が画面の外になる。見る所: `stages-room-ex/1798627723913` 9.5秒 **直した。** `medium` は、部屋の中央の二人を写す場所。机の人は `at-the-table` を使うよう、見る場所の説明に書いた（`src/stages/rooms/plan.ts`）。カメラは変えていない。
- [x] **E7** ★ `stages/kitchen` こんろの前の人の頭と、換気扇が重なる。見る所: `props-kettle-hand1` 2.5秒 **直した。** 換気扇を20 cm上げた（`src/stages/kitchen/layout.ts`）。
- [x] **E8** ★ `stages/room` に置いた `lenscabinet` の天板に、薄い半円が映る。原因は未確認。見る所: `props-lenscabinet-ex/1798619678158` 2.7秒 **不具合ではない。** 机の向こうにある丸椅子の座面。説明文を直した。
- [x] **E9** ★ 街の通りの端で建物が途切れ、草地と海が見える（1880年代のニューヨークの場面）。 見る所: `current-of-light/1798650432766-Q1EmHm` 255.0秒 **直した。** 通りの手前の端にも家を並べられるようにし、この作品で使った（`src/algorithms/grounds/layouts/street.ts` の `front`）。

## 魔法（`spells/`）

- [x] **M1** ★ `thunder` 相手を長いすの前に立たせて倒すと、脚が長いすに重なる。見る所: `spells-thunder/1798629083596` 2.0秒 **直した。** 舞台の長いすがすぐ後ろにあるときは、腰を抜かす台本を検査が断る（`src/play/doable.ts` の `benched`）。
- [x] **M2** ★ `water`・`earth` のけぞった相手が画面の端へ出て、体が切れる。見る所: `spells-water/1798630293163` 2.4秒 **直した。** 全身を写すとき、両端の人に服と腕の幅を空ける（`src/player/framing.ts` の `SKIRT`・`STARTS`）。
- [ ] **M3** ★ `light` 光の中の人の顔が一色に飛び、目だけが光って見える。わざとかもしれない。見る所: `spells-light/1798629387706` 2.2秒
- [ ] **M4** ★ `dark` 夜は、影の帯で相手がほとんど黒くつぶれる。わざとかもしれない。見る所: `spells-dark/1798630327652` 2.7秒
- [x] **M5** ★ `earth` の `sandstone` で、後ろの人が薄く透けて見える。見る所: `spells-earth-way1/1798630344440` 3.4秒 **直した。** 土ぼこりを岩の手前へ出し、薄くした（`src/spells/earth.ts`）。

## F. 決まった寄りや向きで、切れる・隠れる（撮り方を変えれば避けられる）

- [ ] **F1** ★ 人を狙った寄りで、頭が画面の上に切れる（`onlookers`、立ち上がる `horse`、川で洗う人）。見る所: `props-onlookers-there` 8.8秒、`props-horse-acts` 7.6秒
- [ ] **F2** ★ 持っている物が画面の下や端に切れる（`waterjar`・`fieldstone`・`sword`・`palette`）。見る所: `waterjar-hold` 5.4秒、`props-palette-yori` 6.0秒
- [ ] **F3** ★ 腰に差した剣を狙うと、人の胴だけが映る（`scabbard`）。地面に書く棒を狙うと、人も棒も映らない（`pen`）。見る所: `props-scabbard-near` 1.8秒、`props-pen-suna` 12.2秒
- [ ] **F4** ★ 運転席の助手を胸までの寄りで狙うと、背中側から写る。見る所: `props-drivingseat-ex/1798612281207` 8.0秒
- [ ] **F5** ★ 窓ぎわへ歩く人を追うと、窓枠が画面の真ん中をふさぐ。見る所: `props-stool-ex/1798612140055` 10.3秒
- [ ] **F6** `gasbag` は吸う間、横からでも袋が顔を隠す。`toothpliers`・`mouthmirror` は使った後、歯医者の陰に隠れる
- [ ] **F7** ★ `airspeed` の寄りに計器が写らない。`smallgear` は広場で針の箱が裏を向く。`linestosigns` の接写に板のすき間が映り、`madeplain` は小さい部屋で右下が切れるという報告（未確認）。見る所: `props-airspeed-there` 3.3秒、`props-smallgear-does` 59.1秒
- [ ] **F8** `dropwork` はびんの底が滴を隠す。`shovel` は掘り終えると柄がカメラを向く。`apple` は下げた指に隠れる。`bed` は足側の板に人が隠れる
- [ ] **F9** ★ 部屋で、寝ている人を高い所から撮ると、天井の灯りが手前をふさぐ。見る所: `props-sickbed/1798632300042` 0.2秒
- [ ] **F10** ★ `props/steelship` 足もとで船を向く人を正面から寄ると、カメラが胴の中に入り、灰色一色になる。`the-fluff-robot` の場面は人同士が向き合うので、正しく写っている（撮って確かめた）。見る所: `props-steelship/1798632239165` 5.6秒
- [ ] **F11** ★ 肩ごしのカメラで、手前の人の頭が画面の半分をふさぐ。 見る所: `t-who-remembers-the-speed/1798649938261-heLUMe` 206.1秒
- [ ] **F12** ★ 手前の人が、見せたい物（黒板の字、画面、もう1人の顔）を隠す。 見る所: `t-unread-letters/1798649659932-OJjM1I` 422.9秒、`t-game-boy-and-proteins/1798648896467-u5KAAv` 373.5秒、`t-falling-together/1798648710654-3Wej2b` 271.1秒、`t-two-ounces/1798649515321-zOPCcP` 404.3秒
- [ ] **F13** ★ 馬の背や物の枠が、話す人の顔に重なる。 見る所: `t-clever-hans/1798648420488-xJcpgp` 120.8秒、`t-archimedes/1798648319537-3MZHaP` 83.4秒
- [ ] **F14** ★ 図解の頭と下が、画面の外で切れる。 見る所: `t-hisashige/1798649017789-DZaRzm` 64.7秒
- [ ] **F15** ★ 札の始めの字が、電線の束に隠れたまま残る。 見る所: `atlantic/1798650793169-l0A2FM` 464.0秒
- [ ] **F16** ★ 図の札「実験の模式図」が、字幕と名札の下に隠れて読めない。 見る所: `helium/1798651163050-SOBXrV` 225.0秒
- [ ] **F17** ★ 「手の通った坂」の線が、手前に立つ人の背中の上に描かれ、背中に棒が貼り付いて見える。 見る所: `not-one-step/1798651476396-k0vOJh` 480.0秒
- [ ] **F18** ★ 掘る人の左の袖の切り口が画面の中に入り、ちぎれた筒に見える。 見る所: `uphill-boat/1798652038743-z3FONM` 270.0秒
- [ ] **F19** 札「ばねの形」の始めの字が、写真の縁に付いて重なる。 見る所: `dna/1798650739049-rU0bMr` 390.0秒
- [ ] **F20** 札「水銀の重さ」と「空気が押す」が近すぎ、どの矢印の札か分からない。 見る所: `pascal/1798651621548-NJJFxH` 45.0秒

## G. 説明や名前の側を直す

- [x] **G1** ★ 日本語の名前が、同じつづりの立ち位置の名前になる物が3つある。指輪 `ring` が「馬の立つ所」、着陸の景色 `landing` が「踊り場」、机 `table` が「台の前」。`scripts/play/japanese.ts` が、物と立ち位置の名前を1つの表で持つため **直した。**
- [x] **G2** ★ 日本語の名前が無く、英語のまま出る物が3つある（`horse`・`soundwaves`・`fivethousand`） **直した。**
- [x] **G3** ★ `coastship` いかりの下りる秒が、説明は2.7〜5.4秒、実際は7.4〜10秒 **直した。**
- [x] **G4** ★ `rustylock` 扉の開き切る秒が、説明は4.6秒、実際は3.9秒 **直した。**
- [x] **G5** ★ `hundredsquares` 説明書の値の名前が古く、文も崩れている **直した。**
- [x] **G6** `beaksizes` 説明は「灰色の影」、絵は薄いベージュ。`capbin` 説明は「膝の高さ」、実際は腿から腰 **直した。**
- [x] **G7** 説明書の勧める寄りで、端が切れる（`cheesemite`・`atomweights`・`sandroad`・3.6×2 m の板）。`earthwindow` の「窓の前の人の背に地球」は、壁だけになることがある **直した。**
- [x] **G8** ★ 説明書と登録の説明に、検査で落ちる書き方がある。槍の `swing` と `thrust`（使えるのは `ready` と `slash`）、`board` の `stands` の「なし」（選べるのは `wheels` と `easel`） **直した。**
- [x] **G9** `sheepflock` のコードの説明にある「18 m 後ろ」が、実際の位置と違う **直した。** 18 m は、群れの真ん中の位置だった。
- [x] **G10** ★ `theater-pretending-to-be-human-rewrite` の計画書で、`enigmabox` が「外観だけ」のまま。今は動く **直した。**

## H. わざとかもしれない（どちらかを決める）

- [ ] **H1** ★ `things/window` `head` が `arch`・`pointed`・`round` だと、`kind` の `sash`・`casement`・`sliding` がまったく同じ形になる（`grid` と `fixed` は違う形になる）
- [ ] **H2** `things/lamp` `lantern` の紙の向こうに骨が見える。`things/lightdesk` は、屋外では消しても点けても同じに見える。見る所: `things-lamp-kinds` 3.1秒
- [ ] **H3** ★ `props/periodictable` `picture` は、裏から見ると板が写らず影だけになる。見る所: `props-periodictable-look` 6.3秒
