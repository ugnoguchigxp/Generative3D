# 配役と台詞の声

シアターの登場人物に LARM の声を割り当て、台詞ごとの音声を作るときの決まりと手順です。標準の声は `theater-ja` の20声です（利用者の決定、2026-12-25）。すべて架空の合成音声で、実在の人には似せません。

作るときの役目は次の3つです。

1. 台本を読む。
2. 登場人物ごとに、声を1つ割り当てる。
3. 台詞ごとに MP3 を作り、台詞の番号にひも付けて、シアターで再生できるようにする。

## 配役の決まり

- 同じ登場人物には、作品を通して同じ声 ID を使う。変装した人も、何十年か後の同じ人も、同じ声にする（花嫁に化けたトール、43歳のゼンメルワイス）。
- 同じ場面で話す人物どうしは、声の響きや話し方で聞き分けやすくする。下の表の作品では、1つの作品の中で2人に同じ声を使っていない。
- 配役には、表示名ではなく `id` を保存する。
- 語りは、どの作品も `young-woman-calm`。同じ人が語る続き物に聞こえるようにするためで、ほかの役には使わない。

## 使える声

「高さ」は、同じ1文を読ませて測った声の高さ（真ん中の値、10 Hz 刻み）です。高さが近い2つを同じ場面に置くと聞き分けにくいので、なるべく20 Hz 以上離します。離せないときは、若い早口と老人の息混じりの声のように、話し方がはっきり違う組にします。

### 成人男性（8声）

| `id` | 年ごろ | 声と、向く役 | 高さ |
| --- | --- | --- | --- |
| `young-man-bright` | 20代 | 明るく軽やかで、反応の速い青年 | 140 Hz |
| `young-man-serious` | 20〜30代 | 落ち着いた中音で、まじめに言い切る | 140 Hz |
| `man-calm` | 40〜50代 | 低めで穏やか。間を取りながら話す | 110 Hz |
| `man-commanding` | 40〜50代 | 太く張りがあり、王や支配人に向く | 200 Hz |
| `older-man-kind` | 70代 | 息を含んだ丸い声で、ゆっくりやさしく話す | 160 Hz |
| `older-man-sharp` | 70代 | 乾いた響きと鋭い語尾。頑固な役に向く | 160 Hz |
| `man-rough` | 30〜40代 | 少しかすれた豪快な声。気さくな親方向け | 210 Hz |
| `man-soft` | 30代 | やわらかく控えめで、静かに語りかける | 110 Hz |

### 成人女性（8声）

| `id` | 年ごろ | 声と、向く役 | 高さ |
| --- | --- | --- | --- |
| `young-woman-bright` | 20代 | 弾むように明るく、笑顔が聞こえる声 | 230 Hz |
| `young-woman-calm` | 20〜30代 | 落ち着いた中音で、滑らかに話す | 220 Hz |
| `woman-firm` | 40代 | 芯があり、要点をはっきり伝える | 240 Hz |
| `older-woman-warm` | 70代 | 息を含んだ穏やかな声で、間合いに余裕がある | 220 Hz |
| `woman-low` | 40〜50代 | 厚みのある低音。女王や院長など堂々とした役向け | 180 Hz |
| `young-woman-dry` | 20〜30代 | 抑揚が控えめで歯切れがよく、淡々と冗談を言う役に向く | 280 Hz |
| `woman-lively` | 30〜40代 | 張りのある声で、気さくに話す | 290 Hz |
| `older-woman-sharp` | 70代 | 細めで高い響き。きびきびと言い切る | 290 Hz |

### 子ども（4声）

| `id` | 年ごろ | 声と、向く役 | 高さ |
| --- | --- | --- | --- |
| `boy-adventurous` | 7〜10歳くらいの男の子 | 元気で前のめりな、わんぱくな役向け | 190 Hz |
| `boy-thoughtful` | 9〜11歳くらいの男の子 | 少し低めで、考えてから話す | 140 Hz |
| `girl-bright` | 7〜10歳くらいの女の子 | よく通る明るい声で、はきはき話す | 410 Hz |
| `girl-gentle` | 8〜10歳くらいの女の子 | 角のないやさしい声で、ゆったり話す | 410 Hz |

## いまの配役

配役は、作品の JSON の、人の `voice.name` と、作品の `sound.told.name`（語り）にあります。台詞の無い人には付けていません。その場にいない人の声だけを聞かせる行（`narrate` の `as`）も、その人の声で鳴ります。

| 作品 | 役と声 |
| --- | --- |
| 電気はどうやって、街に届いたか | 語り `young-woman-calm`、エジソン `man-rough`、テスラ `young-man-serious`。ほかの人は無言。[読み上げ辞書](../scripts/film/current-of-light/voices.ts) |
| 大さじ一杯の、ぼくら | ツブと語り `boy-thoughtful`、リン `girl-bright`、先輩の粒 `man-rough`、ノーマン・ヒートリー `man-soft`、年上の医者 `older-man-kind`。大ぜいの行は、二人から四人の声を重ねる。ほかの人は無言。[読み上げ辞書](../scripts/film/spoonful/voices.ts) |
| 999たす1を、機械にまかせたら | 語り `young-woman-calm`、残した文章の朗読はバベッジ `older-man-sharp`、エイダ・ラブレス `young-woman-dry`、ジーン・ジェニングス `older-woman-warm`。ほかの人は無言。[読み上げ辞書](../scripts/film/carry-the-one/voices.ts) |
| 朝まで、止まらないわり算 | 語り `young-woman-calm`、ブラーマグプタ `young-man-serious`、実験室の人 `man-soft`。ほかの人は無言。[読み上げ辞書](../scripts/film/divide-by-zero/voices.ts) |
| 空をはかるのに、なぜ地面をほる？ | 語り `young-woman-calm`、カーシー `man-calm`、ウルグ・ベク `young-man-serious`。ほかの人は無言。[読み上げ辞書](../scripts/film/ulugh-beg/voices.ts) |
| 心臓の壁に、穴はあるか？ | 語り `young-woman-calm`、イブン・ナフィース `man-calm`、ガレノス `man-commanding`、ハーヴィー `older-man-sharp`、マルピーギ `young-man-serious`。本人の声は、書いた文章か、伝わる言葉の朗読。[読み上げ辞書](../scripts/film/ibn-al-nafis/voices.ts) |
| わたしは、一歩も動いていない | 語り（作り話の貝）`older-woman-warm`、沈括 `man-calm`。ほかの人は無言。[読み上げ辞書](../scripts/film/not-one-step/voices.ts) |
| 八つの酒樽（ヤマタノオロチ） | スサノオ `man-rough`、アシナヅチ `older-man-kind`、テナヅチ `older-woman-warm`、クシナダヒメ `young-woman-dry` |
| 四度目の正直（イーロン・マスクとファルコン1） | イーロン・マスク `man-calm`、ティム・ブザ `young-man-serious`、アン・チナリー `woman-firm`、ザック・ダン `young-man-bright`、シーハン `man-soft`（せりふ無し）、飛行機の乗員 `man-commanding`、若い社員（作り物） `young-woman-bright`、技術者の社員（作り物） `young-woman-dry`、工場の社員（作り物） `man-rough`、ひげの社員（作り物、せりふ無し） `older-man-kind` |
| ゲーム少年と、十億年の宿題（デミス・ハサビス） | デミス・ハサビス `man-soft`、イ・セドル `young-man-serious`、ジョン・ジャンパー `man-calm`、ティム・スティーブンス `young-man-bright`、ファン・フイ `man-commanding`、アンドレイ・ルパス `older-man-kind`、マシュー・ヒギンズ `older-man-sharp`、デンマークの元チャンピオン `man-rough`、同僚 `woman-lively`、語り `young-woman-calm`。学生のハサビス、授賞式の三人、レッグ、シルバー、解説者は無言 |
| 舞台の上の一問一答（ヘレン・ケラー、1920年） | ヘレン・ケラー `young-woman-dry`、お客 `young-man-bright` |
| 夕日と、回る磁石（ニコラ・テスラ） | ニコラ・テスラ `young-man-serious`、友人 `man-rough`、ペシュル教授 `man-commanding` |
| 二十年の遅刻と、動かない寝台（オデュッセイア） | ペネロペ `woman-low`、オデュッセウス `man-commanding`、乳母 `older-woman-warm`、ぼろを着た老人（オデュッセウス） `man-commanding`、求婚者 `young-man-serious` |
| 花嫁トール（スリュムの歌） | トール `man-rough`、花嫁 `man-rough`、ロキ `man-soft`、羽のマントのロキ `man-soft`、お手伝いの娘（ロキ） `man-soft`、フレイヤ `young-woman-bright`、巨人の王スリュム `man-commanding`、ヘイムダル `young-man-serious` |
| 一人では、間に合わない（ハッチンスの、軍艦の調査） | 班長 `man-rough`、記録係 `young-man-serious`、舵の係 `young-man-bright`、機関室の人 `man-calm`、エドウィン・ハッチンス `older-man-kind`（せりふ無し）、日誌の係（せりふ無し）、語り `young-woman-calm` |
| 数字を覚えない、パイロット（ハッチンスの、操縦室の調査） | 若い社員 `young-man-bright`、先輩 `woman-low`、同僚 `man-soft`、別の同僚 `woman-lively`、機長 `man-calm`、副操縦士 `woman-firm`、エドウィン・ハッチンス `older-man-kind` |
| いちばん困っている人に、聞きに行く（フォン・ヒッペルと3M、1996年） | 若い社員 `young-man-bright`、先輩 `woman-low`、リタ・ショア `woman-firm`、エリック・フォン・ヒッペル `older-man-kind`、外科医 `older-woman-warm`、獣医 `man-rough`、メークの専門家 `woman-lively`、お客さん `older-woman-sharp`、二人目のお客さん `older-man-sharp`、三人目のお客さん `man-soft`、受付係 `young-woman-dry`、隣の受付係 `man-calm` |
| うまくいく方法だけでは、危ない（花屋の金曜日） | 若い社員 `young-man-bright`、先輩 `woman-low`、語り `young-woman-calm` |
| 良くする前に、必要かを聞く（イーロン・マスクと、電池の工場） | イーロン・マスク `man-calm`、2021年のイーロン・マスク `man-calm`、電池の安全の係 `woman-firm`、音とゆれの係 `man-rough`、技術の責任者 `man-soft`、カリフォルニアの工場の人 `young-man-serious` |
| 計算のできる馬（賢いハンス、1904年） | オステン `older-man-sharp`、プフングスト `young-man-serious`、シュトゥンプ教授 `man-calm`、グレーテ `woman-lively`、オットー `man-rough`、いまの技術者 `young-woman-dry` |
| 動いたのに、痛くなかった？（ウェルズとウォーレン、1844年から） | ウェルズ `man-soft`、妻のエリザベス `woman-firm`、クーリー `young-man-bright`、コルトン（年を取った姿も同じ声） `man-commanding`、ウォーレン `older-man-sharp`、アボット `young-man-serious`、紳士 `older-man-kind`、歯をぬく男の人 `man-calm`、「いんちきだ」とさけぶ学生（作り物） `man-rough`、老婦人 `older-woman-sharp`、町の人（作り物） `young-woman-bright`、今の歯医者（作り物） `woman-lively`、語り `young-woman-calm`。タフト、見ていた医師、モートンの患者の言葉は、語りが引用して読む。リッグス、モートン、執刀する医師、ニューヘイブンの歯医者、名前を書く人、今の手術室の二人、今の患者は話さない |
| 二つの病棟（ゼンメルワイス） | ゼンメルワイス `man-soft`、43歳のゼンメルワイス `man-soft`、雨の夜の女の人（作り物） `young-woman-bright`、受付の人（作り物） `man-calm`、学生（作り物） `young-man-serious`、助産師の生徒（作り物） `young-woman-dry`、外国から来た学生（作り物） `young-man-bright`、司祭（作り物） `older-man-kind`、年上の医師（作り物） `man-commanding`、今の家の人（作り物） `woman-lively` |
| 動いているなら、見せてほしい（ガリレオとフーコー） | コペルニクス `man-calm`、ベラルミーノ `man-commanding`、ガリレオ `older-man-kind`、茶色の服の友だち（作り物） `man-rough`、黒い服の友だち（作り物） `man-soft`、フーコー `young-man-serious`、見物の男の人（作り物） `young-man-bright`、見物の女の人（作り物） `woman-lively` |
| 七つの橋（オイラーと一筆書き） | リナ（手紙の朗読も担当） `young-woman-bright`、ヤン `young-man-serious` |
| ミツバチの地図 | ハル `young-woman-bright`、ナギ `older-man-kind`、語り `young-woman-calm`。蜂は無言 |
| 金の冠を、もう一度はかれ | 語り `young-woman-calm`。伝承の「エウレカ」とアルキメデス『浮体について』の朗読 `older-man-kind` |
| 地下322メートルの恐竜たち | リク（作り物） `boy-adventurous`、博物館の人（作り物） `young-woman-bright`、キュビエ `older-man-kind`、炭鉱の人 `man-rough`、語り `young-woman-calm`。[読み上げ辞書](../scripts/film/bernissart/voices.ts) |
| 一人分の水（アキバとベン・ペトラ） | ヨナ（作り物） `man-soft`、シモン（作り物） `young-man-bright`、ベン・ペトラ `older-man-kind`、アキバ `man-calm`、40歳のアキバ `man-calm`、井戸の人 `man-rough`、姉（作り物） `young-woman-dry`、妹（作り物） `young-woman-bright`、ハル（作り物） `young-man-serious`、ナオ（作り物） `woman-lively`、語り `young-woman-calm` |
| 読めない文字（シャンポリオン） | シャンポリオン `young-man-serious`、18歳のシャンポリオン `young-man-serious`、ヤング `man-calm`、石のギリシャ語の文 `older-man-sharp`、語り `young-woman-calm` |
| 行かずに測る（地球と月の大きさと遠さ） | ミオ（作り物） `young-woman-bright`、おじいさん（作り物） `older-man-kind`、アリストテレス `man-calm`、ヒッパルコス `man-soft`、語り `young-woman-calm` |
| 丸に十文字（杉田玄白） | 杉田玄白 `man-soft`、83歳の杉田玄白 `man-soft`、前野良沢 `older-man-sharp`、中川淳庵 `young-man-serious`、桂川甫周 `young-man-bright`、西善三郎 `man-rough`、岡新左衛門 `man-commanding`、小倉左衛門 `man-calm`、九十歳のおじいさん `older-man-kind`、語り `young-woman-calm` |
| 人形の顔は、なぜ変わる？（田中久重） | 田中久重（二十代、三十代から五十代、六十代、七十代の姿も同じ声） `man-soft`、語り `young-woman-calm`。ほかの人は話さない |
| 回れ、針金！（ファラデー） | ファラデー（二十一さい、二十九さい、四十歳ごろの姿も同じ声） `young-man-serious`、マクスウェル `man-calm`、語り `young-woman-calm`。ノートと手紙は朗読。ほかの人は話さない |
| 2オンスの謎（ヘルモントの柳から、ソシュールまで） | ソラ（作り物） `girl-bright`、ミドリ（作り物） `woman-firm`、ヘルモント `man-calm`、プリーストリー `man-soft`、インゲンホウス `young-man-serious`、ソシュール `young-man-bright`、語り `young-woman-calm` |
| いっしょに落ちる（ニュートンとアインシュタイン） | カナタ（作り物） `young-man-bright`、館長（作り物） `woman-low`、みなみ（作り物。声だけ） `girl-gentle`、アインシュタイン（特許局のころの姿も同じ声） `man-calm`、ニュートン `man-soft`、語り `young-woman-calm`。学生の2人は話さない |
| 勇気が、逃げた！（ソクラテス） | ソクラテスは利用者の指定で男性ナレーション用の `dandy`、ラケス `man-rough`、ニキアス `man-soft`、リュシマコス `older-man-kind`、メレシアス `older-man-sharp`、語り `young-woman-calm`。息子の一言は語りが伝える。鎧の男、船の人、兵は話さない |
| 空っぽのマスは、水の何倍？（メンデレーエフ） | メンデレーエフ（五十二さいの姿も同じ声） `man-calm`、ボアボードラン `young-man-serious`、語り `young-woman-calm`。二人の声は、本人が書いた文章の朗読。ほかの人は話さない |
| 人間のふりをする機械（アラン・チューリング） | チューリング（二十三さい、戦争のころ、三十代、走る姿も同じ声） `man-calm`、ジェファーソン `older-man-sharp`、走る仲間 `man-rough`、質問する人 `woman-lively`、語り `young-woman-calm`。論文の言葉は、チューリングの声の朗読。ほかの人は話さない |
| 消えるのは、どの光？（イブン・アル・ハイサム） | イブン・アル・ハイサム `man-calm`、カマールッディーン `young-man-serious`、先生のクトブッディーン `older-man-kind`、語り `young-woman-calm`。三人の声は、本に書いた言葉や、記録に残る発言の要約。ケプラーは話さない |

『巨人の肩』第8話「にげる前に、つかまえろ」の配役と読み上げ辞書は、映像用の [voices.ts](../scripts/film/darwin/voices.ts) にあります。語りは `young-woman-calm`、ダーウィンは何さいの姿も `man-calm` です。ほかの人は話しません。

「水曜日の船、木曜日の島」の配役と読み上げ辞書は、[voices.ts](../scripts/lost-day/voices.ts) にあります。船乗りのニコは `young-man-bright`、姉のリアは `young-woman-calm`、船長は `man-rough` です。最後に出す航海記についての一文は字幕だけです。

「大西洋に落とした電線を拾え」では、語り109行を `young-woman-calm`、フィールドの回想や電報など23行を `man-calm`、兄からの電報1行を `older-man-kind`、船と岸のやりとり2行を `young-man-serious` が読みます。船名、年月日、数え方は[作品の読み上げ辞書](../scripts/atlantic/voices.ts)にあります。

『世界の種明かし』第9話「次の一点と、手紙の猫」では、展示担当のカイを `young-man-bright`（43行）、実演担当のシノを `woman-firm`（43行）が演じます。手紙は二人が展示を見ながら紹介します。人名、年代、時間の単位、「縞」「題は決まった」「いらっしゃい」の読みは[第9話の読み上げ辞書](../scripts/quantum-cat/voices.ts)にあります。

## 作品の声を作る

いちばん簡単なのは、[制作画面](../studio/README.md#声)で作品を開き、「声を作る」を押す方法です。人ごとの声の選び直しも、直した台詞だけの作り直しも、そこでできます。

命令で作るときは、台本のファイルを1つ渡します。配役、声の生成、切りそろえ、画面、聞き取りの確認までを、この1つで済ませます。

```sh
bun scripts/sound.ts <台本.json>
```

- 台本はどこにあってもよく、書き換えない。声の付いた作品は `verification-reports/theater/play.html#sound/<ファイル名>` で開く。録音の確認には同じ画面の `#listen/<ファイル名>` を使う。台本の隣の録音を直接読む。`scripts/play/` の中の台本なら、録音は台本の隣の同じ名前のフォルダに入る。
- `voice` の無い人には、性別と年齢が合い、同じ場面の人と聞き分けやすい声を選ぶ（[`casting.ts`](../scripts/sound/casting.ts)）。同じ `seed` で同じ場面に出ない人は、変装か何年か後の同じ人とみなして、同じ声にする（若くなる人は、子や孫とみなして別の声にする）。語りは `young-woman-calm`。性格は台本から分からないので、威厳のある王のように決めたい役だけ、台本に `voice` を書く。12歳までの人には子どもの4声から選び、13歳からは大人の声から選ぶ。
- 台本に間違いがあれば、声を作る前に止まり、どこが違うかを出す。
- 2回目からは、無い声だけを作る。台詞を1つ直せば、その1つだけが新しくなる。
- 付くのは声と、台本が名前で呼ぶ見本の音（`river-1` など）。場面に合わせた効果音・環境音・BGM は、題材ごとの台帳に書く。台詞の無い間は、無音で進む。
- 最後に、いま作った声を LARM に聞き取らせ、書いた字と違う物を `≠` で出す。漢字と仮名の違いだけの物が多い。

`<作品>` には、台本の代わりに、題材（`scripts/play/tales/`）の名前も書けます。鍵は環境変数 `LARM_API_TOKEN` で渡します。番地は `LARM_BASE_URL` か、無ければ隣の `eumenes` の設定から読みます（[`neighbour.ts`](../scripts/sound/neighbour.ts)）。どちらも、ファイルにも画面にも書きません。

```sh
bun scripts/sound.ts <作品>              # まだ無い声と音だけを作り、音の付いた画面にする
bun scripts/sound/check.ts <作品> hear   # 声を全部、もう一度聞き取らせ、台本と比べる
bun scripts/sound/check.ts <作品> reads  # 声が台本のとおりに読んだかを、音で判定する（LARM は要らない）
bun scripts/sound/catalog.ts             # 声の目録を取り直す
```

- 題材の台帳は、台本の隣の `scripts/play/tales/<作品>/score.json` に [JSON で書く](../.claude/skills/theater-tale/sound.md#台帳を書く)。配役と読みは台本から取られるので、二度書かない。
- 1文を作るのに、声の長さの2〜3倍かかる（5秒の声で10〜15秒）。1つずつ頼み、返事が全部届いてから次を頼む（[抜けている音を調べて、まとめて作る](#抜けている音を調べてまとめて作る)）。LARM が混んでいて断ったときと、つながらないときは、10分まで頼み直す。
- 音はすべて MP3 で残し、MP3 で再生する（利用者の決定、2026-12-25）。作った声は台本の隣の `scripts/play/tales/<作品>/voices/` に、効果音と BGM はその1つ上に入り、再生用に切りそろえた物が作品データに入る。どの台詞の声かは、作品の出来事の番号（`e7` など）で結び付く。録音はエピソードの一部なので、台本と一緒に git に入れる（利用者の決定、2026-12-26）。共通プレーヤーの作品データ、確認用の一覧と切りそろえた音は、録音から LARM 無しで作り直せるので、git に入れない。台本から消えた台詞の録音は、`bun scripts/sound.ts` が `verification-reports/sound/<作品>/unused/` へ移す。
- 字幕（`text`）はそのままにして、合成に渡す文を[読み上げ辞書](#読み上げ辞書)と台詞の「読み」で決める。
- 一字ずつ並べた漢数字（一八八二年、三〇分）は、そのまま渡すと一字ずつ読まれる。渡すときに算用数字（1882年、30分）へ自動で直すので、台本は漢数字のままでよく、`voice.read` も要らない（[`reading.ts`](../src/player/reading.ts)）。七十年や千八百八十二年は直さない。
- 同じ文を同じ声で頼み直しても、同じように聞こえる声が返る。読み違いは、かな、カタカナ、読点の位置で直す。かなにすると悪くなる文もあるので、直した後にもう一度聞き取らせる。
- **漢字の読み違いは、`hear` では分からない。** 聞き取りは、意味の通る漢字に直して書く。「かねの箱」と読んだ声も「金の箱」と書かれ、`=` になる。`reads` で判定する（[`reads.ts`](../scripts/sound/reads.ts)、[使い方](../.claude/skills/theater-tale/reading.md)）。
  - 音をそのままかなで書き取るモデルに聞かせ、辞書が言う台本の読みと比べる。違う所は、どちらの読みが音に合うかを点数にし、6点以上を `✗` で出す。声を作った直後にも、新しい声だけを自動で判定する。
  - OpenJTalk と Sudachi の2つの辞書の読みが割れる漢字は、`?` で出す。OpenJTalk は「録って」を「ろくって」と読むので、1つの辞書だけでは見逃す。どちらが正しいかは、人かエージェントが文の意味で決め、`voice.read` に書く。数や、「はなし・ばなし」のような濁りの違いは、OpenJTalk のほうが間違えることも多いので、声が Sudachi の読みだったときだけ `?` で出す。
  - 確かめた値（2026-12-26）：わざと1語を読み違えた声は19本中19本、途中で切れた声と言葉が抜けた声は8本中8本ずつを見つけた。同じ言葉を2度言う声は、8本中3本だけ。正しいと思っていた219行では、2行を疑った。27作品の1,283行では48行を疑い、そのうち10行ほどは、声が正しく、辞書が間違っていた（札を「さつ」、七人を「しちにん」）。`✗` は、声と辞書のどちらが正しいかを、文の意味で見てから直す。
  - アクセント、間、気持ちの込め方は分からない。
  - 初めの1回だけ、モデル（383 MB）と辞書（350 MB）を `downloads/reads/` に取る。python3 の numpy・torch・transformers が要る。
- 聞き取りも間違える。同じ音の別の語（「教皇」と「強硬」）、名前、短い一言は、違って出ても声が正しいことがある。
- 速さと高さは、このモデルには頼めない。変えたいときは人の `voice` の `pace` と `high` で、作った後の音を直す。20声は初めから話し方が違うので、ふだんは書かない。

### 抜けている音を調べて、まとめて作る

```sh
bun scripts/sound/missing.ts                    # 全作品。台本を読み、対応する mp3 があるかを調べる（数秒。LARM は要らない）
bun scripts/sound/missing.ts <作品>              # その作品の抜けを全部。どの台詞の、どの mp3 が無いかを出す
bun scripts/sound/missing.ts <作品> --list       # ある物も含めた、台詞・効果音・BGM と mp3 の対応表
bun scripts/sound/fill.ts [作品]                 # 抜けている声を、1行ずつ順に作る
bun scripts/sound/fill.ts [作品] --sounds        # 効果音と BGM の抜けも LARM で作る
bun scripts/sound/unused.ts --dry-run             # 未使用の録音を一覧表示する
bun scripts/sound/unused.ts                       # 未使用の録音を削除する
```

`<作品>` は、題材の名前、台本のファイル（`scripts/play/tea.json`）、`works/` の作品のフォルダ（`works/pascal`）のどれか。いくつ並べてもよい。

`unused.ts` は全作品の台本・音の台帳と映像の録音一覧を読み、各作品の録音フォルダにある MP3 を調べます。`works/` の作品の録音は、その作品の JSON かコードか、その作品のフォルダに触れるほかのコードが名前を呼んでいれば残します。`music-${name}-1` や `"music-" + name + "-1"` のように組み立てた名前も数えます。題材の録音は、映像の制作コードがそのフォルダに触れていれば、流用の可能性があるため残します。音の棚や、作品として認識できないフォルダは対象外です。作品を一つでも読めなければ削除せずに止まります。`--dry-run` では削除せずに候補を表示します。

調べる（[`missing.ts`](../scripts/sound/missing.ts)）：

- **声**は、台本と `voices.json`（[前からの36作](film-json.md#前からの36作の声と音)は `voices.ts`）の全行を調べる。録音のファイル名は、読みと声から決まる。台詞、読み、配役のどれかが変わると名前も変わるので、前の台詞の録音が残っていても「無い」になる。
- **効果音と BGM** は、題材なら台帳の全部のテイクと、場面や出来事が名前で呼ぶ音を調べる。`works/` の作品なら、JSON が `{ "$asset": "….mp3" }`、コードが `new URL("….mp3", import.meta.url)` で呼ぶファイルを調べる。
- ファイルがあっても、mp3 として読めない物は「壊れている」、台詞に対して短すぎる声は「途中で切れている」と出し、抜けに数える。読み違いは分からない（`check.ts <作品> reads` で調べる）。
- 台帳の効果音が指す出来事が台本に無いときと、BGM の指定が無い場面も出す。場面の BGM は、わざと付けないこともあるので、抜けには数えない。
- 抜けがあれば、終了コードは1。

作る（[`fill.ts`](../scripts/sound/fill.ts)）：

- 1行の声が返り、ファイルに保存できてから、次の行を頼む。済んだ分の記録は録音のファイルそのものなので、途中で止めても、同じ命令で続きから始まる。
- 作れない行は `✗` で出して飛ばす。2行続けて作れなければ、LARM の不調とみなして全体を止める。作っている間に台本が変わった作品は、ほかの作品のあとで台本を読み直して続ける。
- 音がそろった題材は、作品データを更新し、全行の読みと、音の混ざり方（大きさ、間、長い無言、BGM の長さ）を検証する。結果は `verification-reports/sound/<作品名>/checked.txt` に残る。`✗` の行は[収録後の自動修正](#収録後の自動修正)で直す。`works/` の作品は読みの検証まで進み、残る仕事（[`mix.ts`](../scripts/film/mix.ts) と `film page`。[前からの36作](film-json.md#前からの36作の声と音)は、その作品の命令）を出す。
- BGM と、機械や波のような効果音は、ふだん Csound で作る（[音の手引き](../.claude/skills/theater-tale/sound.md)）。そのため `--sounds` を付けたときだけ、題材の台帳の言葉で LARM に頼む。付けなければ、効果音か BGM が抜けている題材の画面は作り直さない。
- **LARM に物を作らせる依頼は、このMacで同時に1つ**（[`neighbour.ts`](../scripts/sound/neighbour.ts) の `larmHere`）。声、効果音、曲、聞き取りのどれも、別の端末や別のエージェントが動かした物も、同じ列に並ぶ。長い収録が2つあれば、1つずつ交互に進む。止まったプログラムの番は、自動で次へ移る。制作画面の「声を作る」だけは、この列に入らない。
- `sound.ts` と `fill.ts` は、同じ題材を同時に1つしか触らない。後から始めた方は、前の方が終わるまで待つ。

## 読み上げ辞書

制作画面の「音と時刻」で「読み上げ辞書」を開き、表記と読み方を登録します。共通の語を押すと、今の読み方が欄に入ります。直して登録するとその作品だけに効き、「共通に戻す」で元に戻せます。

台本では作品の `sound` に `dictionary` を加えます。たとえば[『ミツバチの地図』](../scripts/play/tales/bee-map.json)では、自然館を指す「館の中」を「かんの中」と読みます。

```json
{
  "sound": {
    "dictionary": { "館": "かん" }
  }
}
```

1. **台詞の指定**があれば、`say` や `narrate` の `voice.read` を文全体の読みとして使います。辞書は通しません。声の帯を選ぶと「読み」欄で直せます。空にすると辞書で決まる読みが薄い字で見えます。
2. **作品の辞書**で、同じ表記に対する共通の読みを上書きできます。[『花嫁トール』](../scripts/play/tales/thor-the-bride.json)の「館」は「、やかた」として、少し間を置きます。
3. [**共通の辞書**](../src/play/dictionary.ts)には「館（やかた）」「録って（とって）」「日時計（ひどけい）」「夏至（げし）」があります。どちらの辞書にもない部分は元の文のまま渡します。

漢字の連なりの途中では置き換えません。「博物館」「自然館」「図書館の館長」には「館」の指定が効かないので、必要なら熟語ごと登録します。カタカナ同士、英字と数字の連なりも同様です。同じ位置から始まる語が複数あれば長い方を使い、置き換えた読みは引き直しません。文脈で読み分けるところは、長い語句か台詞の「読み」で指定してください。

読みが150文字を超えると、台本の検査でその台詞を知らせます。文を分けるか、読みを短くします。次の録音では合成に渡す文が変わった台詞だけ新しい声が必要です。`bun scripts/sound/check.ts <作品> reads` も、辞書と台詞の指定を反映した読みで録音を確かめます。

### 収録後の自動修正

シアターの制作を担当するエージェントは、収録後に [theater-readings](../.agents/skills/theater-readings/SKILL.md) で全行を検査します。文脈に照らして誤読と判断した語を、その作品の辞書に追加します。1行だけの例外には `voice.read` を使います。手元の作品を直すときは「$theater-readings で『花嫁トール』の読みを直して」のように頼めます。

修正の前に `bun scripts/sound/rerecord.ts <作品> '{"dictionary":{"乳母":"うば"}}'` で影響する台詞と読みを確かめます。`--try` を付けると、変わる台詞を作品の外（`verification-reports/sound/<作品>/tried/`）に録り、前の録音と比べた結果を出します。作品は変わりません。同じ命令に `--apply <照合番号>` を付けると、台本に反映し、収録と全行の再検証を行います。読みが変わらなければ何もしません。すでに同じ声の録音があれば再利用し、`--try` で録った物があればそれを入れます。直すのはまとめて1回で、残った行は利用者の確認に渡します。

## LARM の API

既存の LARM の接続先と認証を使います。モデルは `theater-ja`、Agent Profile を指定する場合は `tts-theater` です。

### 声の目録

`GET /v1/audio/voices?model=theater-ja`

`voices` の各項目に、`id`、`display_name`、`description`、`group`、`age` が入っています。選択肢は、必ずこの応答から作ります。このリポジトリでは `bun scripts/sound/catalog.ts` が応答を [`scripts/sound/theater-voices.json`](../scripts/sound/theater-voices.json) に写し、音の棚（[`scripts/sound/shelf.ts`](../scripts/sound/shelf.ts)）と制作画面の選択肢がそれを読みます。

### 台詞の音声

`POST /v1/audio/speech`（`Content-Type: application/json`）

```json
{
  "model": "theater-ja",
  "voice": "boy-adventurous",
  "input": "ほら、森の向こうに明かりがついたよ！",
  "response_format": "wav"
}
```

- 応答は WAV のバイナリで、24 kHz・16 bit・モノラル。`mp3` は頼めない（400 が返る）ので、受け取ってすぐ MP3 に変える（[`keepVoice`](../scripts/sound/cut.ts)）。効果音と BGM は、MP3 で返すように頼む。
- 1回に送れるのは150字まで。通常は一文ずつ送る。
- 読みを指定したい漢字は、`input` だけをかなにする。

## 前の声

`maid`・`lady`・`dandy`・`fellow`・`butler` は、20声が入る前の声です。これを使っている作品が鳴らなくならないように棚に残してあり（`former`）、制作画面では、いま使っている人にだけ選択肢として出ます。新しい配役には使いません。VOICEVOX も使いません（利用者の決定、2026-12-25）。
