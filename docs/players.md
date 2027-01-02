# 野球とサッカーの演者

1920年ごろから今までの野球とサッカーの選手を、値で着せて、球を使う動きをさせます。

描くのは、服の形、柄、色、番号と用具だけです。文字、紋章、国旗、メーカーの印、スポンサーの広告は入れません。

## 着せる

```json
{ "seed": 12, "kit": "japan-2026", "wear": { "number": "10" } }
```

- `kit` は[チームの一覧](#チーム)の名前です。服の形、色、用具がそろいます。
- 一緒に書いた `wear` と `hair` の値が、チームの値より先に立ちます。`"wear": { "number": "10", "topColour": "#2b2b33" }` なら、上だけ別の色です。
- 顔立ち、肌、体つきは、チームでは変わりません。
- `"strong": "left"` は左利きです。左で打ち、左で投げ、左足で蹴ります。左で打って右で投げる人は、これに `"wear": { "mittHand": "left" }` とグラブを足します。
- 捕手とゴールキーパーは、`kit` と一緒に `"costume": "sport.catcher"`、`"sport.keeper"` を書きます。捕手はチームの服に、チームの色の胸当てと脛当てを重ねます。キーパーは、ほかの選手と違う色の上を着て、切り替えと靴下だけがチームの色です。

### 自分のチームを作る

チームは値の集まりなので、`kit` を使わずに同じ物が書けます。

```json
{
  "seed": 12,
  "costume": "sport.footballNow",
  "wear": {
    "top": "gameShirt", "topColour": "#5b2a86",
    "pattern": "plain",
    "blocks": "sash", "blocksColour": "#f2c230",
    "bottomColour": "#25242a", "bottomBlocks": "sideBand", "bottomBlocksColour": "#f2c230",
    "stockings": "topBand", "stockingsColour": "#5b2a86", "stockingsTrimColour": "#f2c230",
    "number": "9", "numberFront": "middle"
  }
}
```

何度も使うチームは、`src/people/kits-nations.ts`（サッカー）か `src/people/kits-baseball.ts`（野球）に1行足すと、名前で呼べます。サッカーは、上、2つ目の色、下、靴下の4色で足ります。

```ts
now("atlantis", "アトランティス", ["#5b2a86", "#f2c230", "#25242a", "#5b2a86"]),
```

`costume` だけを書いて `kit` も色も書かなければ、`seed` から架空のチームができます。

### 変えられる値

`wear` に書きます。色は `#rrggbb` です。

| 書く所 | 値 |
| --- | --- |
| `top`、`bottom`、`shoes` | [年代ごとの形](#年代の形)の名前。どれとどれも組み合わせられる |
| `pattern`、`patternColour`、`patternSize` | 無地 `plain`、細い縦じま `chalkLines`、太い縦じま `broadUprights`、横じま `hoops`、市松 `checks` など |
| `blocks`、`blocksColour` | 2つ目の色の場所。首と袖の縁 `trims`、合わせ目に沿う線 `piping`、襟と袖口 `collar`、左右 `halves`、四つ割り `quarters`、胸の帯 `chestBand`、たすき `sash`、中央の縦帯 `centreStripe`、脇 `sides`、肩から袖 `shoulders`、胸の山形 `chevron`、袖 `sleeves` |
| `bottomBlocks`、`bottomBlocksColour` | 下の脇の帯 `sideBand`、細い線 `sideLine`、裾の縁 `hemLine` |
| `number` | 背番号。3桁までの数字を文字列で書く。`""` は番号なし |
| `numberFront` | 前の番号。なし `none`、胸の中央 `middle`、左の腹 `side` |
| `numberColour`、`numberEdgeColour` | 番号の色と縁の色。書かなければ、地の色から読める色を選ぶ |
| `numberFrontColour` | 前の番号だけの色。書かなければ背番号と同じ |
| `undershirt`、`undershirtColour` | 袖から出るアンダーシャツ。`long`、`half` |
| `stockings`、`stockingsColour`、`stockingsTrimColour` | 無地 `plain`、上の折り返し `topBand`、三本の輪 `rings`、横じま `hoops`、あぶみ形 `stirrups`、切れ込みの深いあぶみ形 `highStirrups` |
| `mitt`、`mittColour`、`mittHand` | 指の短い昔のグラブ `oldFielder`、今のグラブ `fielder`、捕手のミット `catcher`。はめる手は `left` か `right` |
| `gloves` | 打者の手袋 `battingGloves`、キーパーの手袋 `keeperGloves` |
| `wraps` | 捕手の脛当て `shinGuards` |

帽子は `hair` の `hat` に書きます。昔の丸い帽子 `oldBallCap`、つばの長い帽子 `ballCap`、打者のヘルメット `battingHelmet`（両耳を覆う）・`battingHelmetLeft`（左耳だけ。右打ち用）・`battingHelmetRight`（右耳だけ。左打ち用）、捕手の面 `catcherMask` です。つばだけ別の色にするときは `hatTrimColour` を使います。

人物を作る画面（`bun scripts/people/creator.ts`）の「服と小物」でも、同じ値を選べます。

## 年代の形

`costume` に書く名前です。

| 名前 | 年代 | 形 |
| --- | --- | --- |
| `sport.baseballFlannel` | 1920〜60年代 | ゆったりした厚い毛織りのボタンシャツ、ひざ下で絞るズボン、あぶみ形の靴下、丸い帽子 |
| `sport.baseballKnit` | 1970〜80年代 | 体に沿うかぶりのシャツ、布のベルト、細いズボン、深いあぶみ |
| `sport.baseballNow` | 1990年代〜 | 前開きのシャツ、足首までの長いズボン |
| `sport.footballHeavy` | 1920〜40年代 | 襟のある厚い長袖、ひざまでの下、足首を覆う革靴 |
| `sport.footballCotton` | 1950〜60年代 | 軽い綿のV首か丸首、短い下、くるぶしより低い靴 |
| `sport.footballTight` | 1970〜80年代 | 細い化繊のシャツ、大きな襟かV首、とても短い下 |
| `sport.footballWide` | 1990年代 | 襟のあるゆったりしたシャツと、幅のある下 |
| `sport.footballNow` | 2000年代〜 | 軽く体に沿うシャツ、ひざ上の下 |
| `sport.keeper`、`sport.catcher` | 今 | ゴールキーパーと捕手 |

年の区切りは、次の資料によります。

- **野球**：大リーグの服は1970年から伸びる生地のかぶりに変わり、1973年には全球団が替えた。かぶりの服は1990年代の初めに無くなった。背番号は1929年から広まり、1930年代の半ばにほぼ全球団が付けた（[Major League Baseball uniforms](https://en.wikipedia.org/wiki/Major_League_Baseball_uniforms)、[Baseball-Reference](https://www.baseball-reference.com/bullpen/Styles_throughout_the_Ages)）。1927年の2着に番号が無いのは、このためです。
- **サッカー**：1940年代までは襟か編みひもの付いた厚い服。1950年代の半ばに軽いV首、1960年代に丸首、1970年ごろから大きな襟。下は1970〜80年代がいちばん短く、1990年代に服全体がゆったりし、2000年代から体に沿う（[Kit (association football)](https://en.wikipedia.org/wiki/Kit_(association_football))、[Historical Football Kits](https://www.historicalkits.co.uk/)）。

境目の年には新旧が並んで使われました。年代の中の細かな違いは、`top` などを替えて出します。

## チーム

名前の正本は `src/people/kits-nations.ts` と `src/people/kits-baseball.ts` です。

- **2026年のワールドカップの48代表**：`japan-2026` のように、国と年で呼びます。1着目（ホーム）だけです。2着目と、試合ごとの組み合わせは持ちません。
- **過去の代表29着**：1930年のウルグアイから2022年の日本まで。女子は `japan-women-2011` と `usa-women-2019`。
- **2026年の大リーグの30球団**：`yankees-2026`、`red-sox-2026`、`dodgers-2026` のように、球団と年で呼びます。ホームの1着だけです。
- **野球の過去の7着と代表2着**：都市と年で呼びます。`new-york-1927`、`tokyo-1963`、`los-angeles-2024` など。代表は `japan-2023-baseball` と `usa-2023-baseball`。
- **遠征の服**：代表のほかの野球の名前には、どれも後ろに `-away` を付けられます（`yankees-2026-away`）。灰色の地にして縦じまを外した物を、ホームの1着から自動で作ります。球団ごとの遠征だけの柄（ツインズの縦じまなど）は持ちません。

### 色の根拠

| 範囲 | 根拠 |
| --- | --- |
| 2026年の上と下 | [Historical Football Kits の2026年大会](https://www.historicalkits.co.uk/international/tournaments/fifa-world-cup/2026/2026-index.html)と、[FIFA の試合ごとの色の指定](https://inside.fifa.com/organisation/news/match-colour-designations-world-cup-2026-group-stage) |
| 2026年の靴下 | 多くは、2016年までの[代表の色の一覧](https://rsssf.org/colours/natteams.html)から取った。2026年の物とは違うかもしれない |
| 大リーグの色 | [球団ごとの色の一覧](https://teamcolorcodes.com/mlb-color-codes/) |
| 大リーグの前の番号 | [前に番号のある球団の一覧](https://colorwaysports.com/stories/mlb-teams-with-numbers-on-front-of-jersey)。遠征の時だけ付ける4球団（カブス、タイガース、マリナーズ、ナショナルズ）は、遠征の服だけに付く |
| 大リーグの縁取りの線と、番号の色の一部 | 広く知られた形。1着ずつ資料と突き合わせてはいない |
| 過去の代表と、過去の野球 | 広く知られた色と形。1着ずつ資料と突き合わせてはいない |

色は、見た目の近い色に丸めてあります。布の細かな模様（地紋やぼかし）と、チームの名の文字は省いています。

## 登録済みの選手

`catalog/people/` の選手28人は、よく知られた時期のチームの服が既定です。

```sh
bun scripts/cast.ts find "大谷翔平"
```

- 前からの普段着も `variants` に残してあります。同じ年齢なら `30b` のように `b` が付きます。
- 引退後の姿で登録していた人には、現役のころの年齢の姿を足しました。引退後の年齢で頼むと、普段着の姿が出ます。
- 差し替えで `--keep-clothes` を付けると、チームの服を脱いで、役の衣装を着ます。
- 番号、利き手、年齢は広く知られた事によります。

## 球を使う動き

台本の[身ぶり](play.md#身ぶり)に書きます。球とバットは、動きの間だけ手や足もとに出ます。小道具として登録する必要はありません。

```json
[
  { "id": "a1", "do": "gesture", "who": "ace", "how": "pitch", "to": "slugger" },
  { "id": "a2", "do": "gesture", "who": "slugger", "how": "bat", "to": "ace" },
  { "id": "a3", "do": "gesture", "who": "backstop", "how": "catch-low", "to": "ace" }
]
```

**野球**

| `how` | すること | 長さ |
| --- | --- | --- |
| `pitch` | 足を高く上げて大きく踏み出し、上手から投げ、片足で残ってから戻る | 4.8秒 |
| `pitch-side` | 同じ踏み出しで、上体を腕の側へ倒し、横手から投げる | 4.8秒 |
| `pitch-under` | 腰を深く落として踏み出し、上体を前と腕の側へ倒し、地面の近くから投げる | 4.8秒 |
| `throw-ball` | 一歩大きく踏みこんで、肩の上から投げる。野手の送球 | 3.5秒 |
| `bat` | 構え、足を上げ、踏みこんで振り、球に当てる | 3.2秒 |
| `swing-miss` | 同じ振りで空振りする。球はバットの下を抜ける | 3.2秒 |
| `bunt` | 投手の方へ向き直り、片手をバットの太い方へ滑らせて、球を転がす | 3.0秒 |
| `catch-ball` | 両手を顔の前へ上げて捕り、胸へ下ろす | 2.4秒 |
| `scoop-ball` | 走り寄って腰を落とし、地面近くでゴロを捕る。前に2mの空きが要る | 2.5秒 |
| `catch-low` | 捕手。深くしゃがみ、ミットを前に構えて捕る | 声が終わるまで（4秒から） |
| `knee-catch` | 捕手。片ひざを地面について捕る | 声が終わるまで（4秒から） |

**サッカー**

| `how` | すること | 長さ |
| --- | --- | --- |
| `shoot-ball` | 3mほど助走して、足の甲で強く蹴り、歩いて戻る。前に3mの空きが要る | 4.8秒 |
| `long-ball` | 長い助走から、高く遠くへ蹴り、歩いて戻る。前に3mの空きが要る | 4.4秒 |
| `volley` | 踏みこんで、浮いた球を落ちる前に蹴り、歩いて戻る。前に2.5mの空きが要る | 3.6秒 |
| `pass-ball` | 2歩寄り、足の内側で転がして渡し、歩いて戻る。前に1.5mの空きが要る | 3.7秒 |
| `throw-in` | 足を前後に開き、両手で頭の後ろから投げ入れる | 1.9秒 |
| `trap-ball` | 1歩踏みこみ、外へ向けた足の内側を前に出して球に当て、引きながら止める。歩いて戻る。前に1.5mの空きが要る | 3.4秒 |
| `chest-trap` | 1歩踏みこんで腰を落とし、両腕を開いて体を反らし、高い球を胸で受けて前へ落とす。歩いて戻る。前に1mの空きが要る | 3.4秒 |
| `thigh-trap` | 1歩踏みこんでももを高く上げ、両腕を開いて高い球を受け、ももを下げながら前へ落とす。歩いて戻る。前に1.5mの空きが要る | 3.5秒 |
| `head-ball` | 走りこんで両足で跳び、空中で体を反らしてから、上体を振って額で打つ。歩いて戻る。前に2mの空きが要る | 3.0秒 |
| `dive-head` | 走りこんで前へ飛び、額で打つ。腹ばいで着き、手をついて起き、歩いて戻る。前に3.5mの空きが要る | 5.5秒 |
| `save-ball` | キーパー。利き手の側へ体を倒して跳び、両手で捕る。横向きに着き、球を抱えて起き、歩いて戻る。そちらに3mの空きが要る | 5.4秒 |
| `catch-high` | キーパー。両足で跳び、頭の上で捕って胸に抱える | 2.5秒 |
| `dribble` | 球を足もとに置いて進む。歩きながらでも走りながらでもできる | 声が終わるまで（4秒から） |

- どれも立っている人だけの動きです。手を使う動きには、空いた両手が要ります。
- **受け渡し**：同じ組で、送る人の `to` に受ける人を書くと、受ける人が捕る瞬間に球が届くように、始まりがそろいます。送る側は、投球の3つと `throw-ball`・`shoot-ball`・`long-ball`・`pass-ball`・`throw-in` です。受ける側は、`bat`・`bunt`・`swing-miss` と、捕る、止める、頭で打つ、`volley` の動きです。頭や `volley` で打った球は、その先で受ける人とはそろいません。
- 投球に `bat` か `bunt` と、捕手の動きが並ぶと、球は打者に当たって飛び、捕手の所へは来ません。打者が `swing-miss` なら、球は捕手のミットに収まります。
- 利き手、利き足の側の動きになります。左利きなら左右が入れ替わります。
- 1人でする動きの球は、正面から来て、18mほど先で消えます。球が地面を跳ねたり、物に当たって返ったりはしません。
- グラブは `wear.mitt` を書いた人だけが着け、捕った球はその中に収まります。書かなければ素手で捕ります。
- 球の速さは見て分かる範囲に抑えてあり、計算した弾道ではありません。

### 動きの元

`bat` と `swing-miss` と `dribble` のほかは、人の動きを計測した記録を、選手の体に移した物です。特定の選手のフォームや、試合の映像を写した物ではありません。

記録は、カーネギーメロン大学の動作の記録集（[CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/)）です。写す、変える、配る、売る物の中に入れることは、許可なしにできます。記録そのものを売ることは、形を変えても認められていません。大学の求める謝辞は次のとおりで、[第三者の素材とライセンス](../THIRD-PARTY-LICENSES.txt)にも書いてあります。

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

| 動き | 使った記録の番号 | そのままでない所 |
| --- | --- | --- |
| `shoot-ball`、`long-ball` | 11_01、10_06（球を蹴る） | 戻りは別の記録 |
| `volley`、`pass-ball` | 74_04、74_03（蹴る） | 速さを落とした。パスは足を外へ向け、低くした |
| `pitch`、`throw-ball` | 124_01（野球の投球） | 送球は、上げる足を低くした |
| `pitch-side` | 同じ | 上体を腕の側へ倒した。腕の角度は、[肩ではなく上体の傾きで変わる](https://pmc.ncbi.nlm.nih.gov/articles/PMC10601404/) |
| `pitch-under` | 同じ | 腰を落とし、歩幅を広げ、上体を前と腕の側へ倒した。腕が地面の近くを通る所は、見た目で合わせた |
| `bunt` | 124_08（バント） | 手とバットは、見た目で合わせた |
| `catch-ball`、`scoop-ball` | 143_20（捕って投げる）、33_01（球を拾う） | ゴロは、手を地面近くまで下げた |
| `catch-low`、`knee-catch` | 139_09（しゃがむ）、139_17（起き上がる） | ミットの構えは、見た目で合わせた |
| `throw-in` | 141_11（投げて捕る） | 両手の振りと反りは、見た目で合わせた |
| `head-ball` | 75_03（走って両足で跳ぶ） | 走る距離を縮めた。反りと腕は、見た目で合わせた |
| `catch-high` | 16_04（高く跳ぶ） | 捕る手は、見た目で合わせた |
| `dive-head` | 127_23（走って飛びこむ）、140_01（腹ばいから起きる） | 2つをつないだ |
| `save-ball` | 143_07（横へ跳ぶ）、140_03（横向きから起きる）、16_33（歩く） | 3つをつなぎ、空中の高さは落ちる速さで決めた |
| `trap-ball` | 74_03（球へ踏みこむ） | 受ける足と腕は、見た目で合わせた |
| `chest-trap` | 74_03、49_22（片足に乗って反る） | 2つをつないだ。腕と、反りの深さは、見た目で合わせた |
| `thigh-trap` | 74_03、86_06（ももを高く上げる） | 2つをつないだ。腕は、見た目で合わせた |
| 歩いて戻る所 | 40_02（後ろ向きに歩く） | 距離を合わせた |

`bat` と `swing-miss` は、打者を測った研究の値を使って、姿で作ってあります。当たる0.57秒前に足が上がり、0.175秒前に着きます。腰を18度、肩を30度ひねって溜め、腰、肩、バットの順に回ります（Welch ほか、1995年。後の論文の引用による）。

体つきは人ごとに違うので、腰と足の場所は足の長さに対する比で、腕は向きで持ちます。地面に着いた足は、記録の揺れを除いて動かないようにしています。1つの動きは、十数個から60個ほどの瞬間で、1KBから5KBです。

記録から作り直すときは、番号の BVH を1つのフォルダに集めて、次を実行します。どの記録をどう使うかは `scripts/play/takes/recipes.ts` にあります。

```sh
bun scripts/play/takes/tell.ts <BVH のフォルダ>
```

仕組みは `src/play/ballgames.ts`（長さと瞬間）、`src/play/rallying.ts`（2人の時刻合わせ）、`src/acting/takes.ts` と `takes-told.ts`（記録から作った動き）、`src/acting/ballgame-poses.ts`（打撃の姿と、球やバットを両手で持つ所）、`src/acting/ballgames.ts`（手足と球を合わせる所）、`src/acting/ballgame-things.ts`（球とバットの形）にあります。

## 検査

```sh
bun run verify test/people-players.test.ts test/ballgames.test.ts test/people-costumes.test.ts test/people-registry.test.ts
```
