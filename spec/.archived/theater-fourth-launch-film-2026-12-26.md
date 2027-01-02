# 題材「四度目の正直」を、事実の順に撮り直す

2026-12-26。**実装・検証済み。絵と音は利用者の確認待ち。音は、作った側では耳で聴いていない。**

利用者の依頼は「台本が酷いので、事実ベースで経過を追う」「小物は悪くないが、映画、ドラマのような作りに」。前の版（同じ日の、20場面・約13分の台本）の、作り物の相手役アンとベン、「お祝いのあいさつ」の紙、やり取りの冗談は全部やめた。小道具は残した。

**言いたいこと**：失敗のたびに、わけを一つ見つけて、一つ直した人たちが、四度目に届いた。

## 何を変えたか

| 前 | 今 |
| --- | --- |
| 作り物の2人が、失敗のたびに感想と冗談を言う | 語りが、起きたことを起きた順に言う。作り物の人は名前の無い社員だけで、一言しか話さない |
| 「お祝いのあいさつ」を引っぱる筋 | 「わけを一つ見つけて、一つ直す」のくり返しが、そのまま筋になる |
| 客席から見た芝居 | 全場面 `seen: "as-film"`。1組ごとに `shot` を書く |
| 打ち上げの絵は、出たら動かない | ロケットの部品が、秒ごとに動く（[`plays`](#部品が秒ごとに動く小道具)） |
| 足した笑い | 無し。可笑しいのは、本当にあった早とちり（合図を「助けて」と聞き違えて、足首を引っぱる）だけ |

## 場面

20場面（上限）、129組。

| 場面 | 起きたこと | 次へ渡す物 |
| --- | --- | --- |
| 1 白いロケット | 2006年3月、初めての打ち上げ | 上がっていくロケット |
| 2 三十四秒 | 管制室。エンジンが止まり、海へ落ちる | めざすのは「地球を回る道」 |
| 3 散らばった夢 | ヘリコプターで渡り、かけらを集める | ブザとマスクの、のちの言葉 |
| 4 一つ目のわけ | ひびの入ったナット。替えて直す | 「わけを、一つ見つけて、一つ直す」 |
| 5・6 二号機、スープの器 | 宇宙には届くが、揺れて回りだす。わけは、残った液の揺れ | 揺れの心配 |
| 7 十一番目の心配 | 心配のリストの十一番目。板を入れて直す | 「二つ目も、直しました」 |
| 8・9 三号機、決して | 切り離しで映像が切れる。マスクが社員の前に立つ | お金が、なくなりかけている |
| 10 八週間 | 電話で「八週間で、次を」 | 期限 |
| 11 三つ目のわけ | 早すぎた切り離し。1秒半を5秒に | **五秒、待てばいい** |
| 12〜15 空の上で 〜 どん、どん、どん | 輸送機の中で胴体がへこみ、ダンが中へもぐって空気を入れる | **1つ目の山** |
| 16・17 午前三時、五週間を、二週間で | ブザへの電話。島で、ばらして直す | 二人で「よし」 |
| 18・19 四号機、五秒 | 上がる。三号機がぶつかった所で、五秒待つ | **2つ目の山** |
| 20 四度目 | 地球を回る道に乗る | |

撮り方（`judge.ts camera`）：絵129枚。歩く人に付いていく8回・67秒、相手の肩越し4回・18秒、顔に寄る6回・14秒、ゆっくり寄る13回・65秒、離れていく2回・12秒。カメラが動いている秒は22%。似た大画面の絵が続かないように、正面・低い所・引きを混ぜ、四号機の発射は、一号機と違う時刻と角度にした。

## せりふと出典

名前のある人のせりふは、出典の言葉を訳して縮めた物だけ。最初の語りで、そう断る。最後の語りで、名前の出ない社員の言葉と場面の細かい所は創作、マスク氏のほかの人の姿は想像、と断る。

| せりふ | もとの言葉 | 出典 |
| --- | --- | --- |
| ブザ「わたしたちの夢が、そこらじゅうに、散らばっていた」 | "Our dreams were literally scattered everywhere." | [ブザ氏への聞き取り](https://www.jeffwardwrites.com/podcast-tim-buzza)（自動の文字起こし） |
| マスク「わたしたちは、ずっと、続けていく。何があっても、必ず、成功させる」 | "SpaceX is in this for the long haul and, come hell or high water, we are going to make this work." | [2006-03-25の文](https://elonemails.com/e/2006-03-25-9b5c41.html) |
| マスク「今は、十一番目まで、聞くことにしている」 | "Now, I ask for the eleven top risks. Always go to eleven." | [The Space Review](https://www.thespacereview.com/article/4130/1) |
| マスク「むずかしいことは、分かっていた」「立ち上がろう。やることは、たくさんある」「わたしは、決して、あきらめない。決して、だ」 | 社員ドリー・シンの回想。"I will never give up, and I mean never" ほか | [回想の写し](https://www.elonx.net/spacex-stories-how-elon-musk-inspired-employees-following-a-third-falcon-1-failure/) |
| マスク「お金は、なんとか、かき集める。八週間で、次のロケットを、打ち上げてほしい」 | "you guys have eight weeks, to launch the next rocket"。ブザ氏が覚えている言葉。語りがそう断る | ブザ氏への聞き取り |
| 飛行機の中の、チナリー、乗員、ダンのせりふ | "get to the front of the rocket"、"Is this thing about to explode? Is it filled with gasoline? …"、"do not throw it out of the back of the airplane"、"You surely have some tools, right?"、"you have got to get me out of here" | ダン氏本人の回想：[Atoms & Bits](https://atomsbitsnewsletter.substack.com/p/relativity-spaces-zach-dunn-on-3d)、[Yahoo の記事](https://www.yahoo.com/news/early-spacex-engineer-crawled-inside-193625328.html) |
| 午前三時の電話の、ブザとチナリーのせりふ | "Is anybody hurt?" "No." "We broke the rocket." "How?" … "Tim, what do we do?" "Just keep going. We don't have anything else we can do." | ブザ氏への聞き取り |
| マスク「できっこないと、たくさんの人が、思っていた」「でも、ことわざにも、あるだろう。四度目の、正直だ」「みんな、おめでとう。みんなの、がんばりが、これを、やりとげたんだ」 | "There are a lot of people that thought we couldn't do it … but as the saying goes, fourth time's the charm"、"Congratulations everyone, this is your hard work that made this happen" | [Spaceflight Now](https://spaceflightnow.com/falcon/004/)、[Space.com](https://www.space.com/5905-spacex-successfully-launches-falcon-1-rocket-orbit.html) |

事実の出典：[ファルコン1](https://en.wikipedia.org/wiki/Falcon_1)、[島から見た人の記録](https://kwajrockets.blogspot.com/2006/03/someones-looking-out-for-that.html)、[1回目の後の説明](https://www.nbcnews.com/id/wbna13933540)、[3回目の後の手紙](https://elonemails.com/e/2008-08-06-a37da5.html)、[4回目の時刻表](https://spaceflightnow.com/falcon/004/080927timeline.html)、[3回目の後の発表](https://www.universetoday.com/articles/elon-musk-i-will-never-give-up-after-falcon-1-loss)。

- **数字が割れている所**：管制室までの距離（「四十キロ」）、八週間（六週間と言う人もいる）、乗っていた人数（「三十人ほど」）、直す見込み。聞き取りの数を取り、「ほど」を付けた。
- **お金**：3回目の直後の発表は「資金は十分にある」、のちの講演は「最後のお金だった」。「四回目は、ファルコン・ワンに使える、最後のお金だった、と、のちに話しています」にした。
- **わけは、断って言う**：1回目のナットは「さびて、ひびが入った、と見られています」。2回目の心配のリストは「電子の装置の」と付けた。
- **言わなかった事実**：三号機に載っていた208人分の遺灰。
- **作った所**：名前の無い社員の一言（「ここだ。ひびが、入ってる」「こんなに、小さな、ナットが」「宇宙だ！」「今度こそ！」「よし！」「行け！」）、部屋の様子、ダンとブザが管制室で並ぶ位置。

### 前の版で調べた出典

前の版の記録から移した（2026-12-27。前の記録は消した）。上の表と一覧に無い物だけ。

| 事実 | 出典 |
| --- | --- |
| 1回目の原因（さびたナット） | [SpaceX の当時の知らせ](http://web.archive.org/web/20060813154905/http://www.spacex.com/updates.php)、[Space.com](https://www.space.com/2643-falcon-1-failure-traced-busted-nut.html) |
| 2回目：回りだした理由 | [SpaceX の報告書](http://web.archive.org/web/20081203154733/http://www.spacex.com/F1-DemoFlight2-Flight-Review.pdf)、[スープのたとえ](http://web.archive.org/web/20070417191104/http://www.spacex.com/updates.php)、[十一番目の心配ごと](https://thespacereview.com/article/4130/1) |
| 3回目の原因と、待つ時間（1秒半から5秒に） | [Spaceflight Now の時刻表の写し](http://web.archive.org/web/20090718095010/http://spaceflightnow.com/falcon/004/080927timeline.html)、「数字を1つだけ」は[ケーニヒスマン氏の聞き取り](http://web.archive.org/web/20230406120022/https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/oral_histories/C3PO/KoenigsmannH/KoenigsmannH_1-15-13.htm) |
| 3回目の後の言葉。"We have flight four of Falcon 1 almost ready for flight"、"I will never give up and I mean never" | [SpaceX の当時の知らせ](http://web.archive.org/web/20080816232828/http://www.spacex.com/updates.php)、[Spaceflight Now](http://web.archive.org/web/20101210071206/http://spaceflightnow.com/falcon/003/index.html) |
| 最後のお金だった | [2017年の講演](http://web.archive.org/web/2018/https://www.spacex.com/sites/spacex/files/making_life_multiplanetary_transcript_2017.pdf) |
| 飛行機の中（ダン氏本人の回想） | [Business Insider の写し](http://web.archive.org/web/20220128110048/https://www.businessinsider.in/science/news/an-early-spacex-engineer-crawled-inside-an-imploding-rocket-on-a-jet-in-mid-air-to-save-the-company/articleshow/81539403.cms) |
| 4回目の後の言葉 | [Spaceflight Now の写し](http://web.archive.org/web/20081219101207/http://spaceflightnow.com/falcon/004/index.html) |
| 今の台本では使っていない："we will build another rocket and try again"（2回目の後）、遊園地、「世界で初めて」 | [Space.com の記事の写し](https://www.globalsecurity.org/org/news/2007/070522-space-bet.htm)、[Christian Science Monitor](https://www.csmonitor.com/Technology/2008/1015/internet-millionaire-takes-aim-at-mars)、[Physics Today](https://physicstoday.aip.org/news/spacex-rocket-reaches-orbit-after-fourth-attempt) |

出典を開いて確かめ、前の版で直した事実：

- 1回目に落ちた場所は、小屋のそばではなく、島のすぐそばの浅い海。人工衛星は、宇宙へ行かずに戻ってきた。
- 飛行機の行き先は、打ち上げの島の近くの島。乗っていたのは三十人ほど。
- 機体は空っぽではない。入っていないのは燃料で、足りないのは中の空気。
- シーハン氏は見張りではなく、足首をつかむ係。「機内は、大喜び」は、だれの回想にも無い。
- 「世界で初めて」と言うなら、「国ではなく会社が開発した」「地球のまわりを回る」を付ける。
- 直す見込みは、5週間、6週間、3か月と言う人がいる。

## 部品が秒ごとに動く小道具

小道具のモデルの部品（`low`・`up`・`legs` など）に、秒と位置・向き・大きさ・見え隠れのキーを書けるようにした。計算は `src/props/modelled/playing.ts`、キーは `src/props/modelled/launches.ts`。台本の出来事 `comeOpen` の時刻が0秒になり、前のコマは覚えない。使っているのは、発射台、大画面（8つの絵）、スープの器のたとえのタンク、胴体のへこみと戻り。書き方は[説明書](../../docs/play.md)。

新しく作った小道具は、発射台 `rocketpad`、残骸 `wreck`、揺れるタンク `slosh`、タンクのふた `tankcap`、燃料のパイプ `fuelpipe`。大画面 `launchscreen` と胴体 `rocketbody` は作り直した。

## 音

BGM と、機械・波・雑音の効果音は Csound（利用者の決定、2026-12-26。道具は別プロジェクト）。声と、金属・水・ヘリコプター・人の音は LARM。

- BGM は、3回目の失敗まで最後の音に届かない節を使い、軌道に乗った所で初めて届く。
- 映像が切れた所、五秒待つ所、午前三時の電話には、BGM を入れない。

| 場面 | 曲（Csound。`csound-studio` の名前） |
| --- | --- |
| 三十四秒、二号機、三号機 | `climbing`（上がっていくが、最後の音に届かない） |
| 散らばった夢 | `scattered` |
| 三つのわけ、スープの器、十一番目 | `searching` |
| 決して | `standing` |
| 八週間 | `countdown` |
| 空の上で | `ten-minutes`（前半の、だれかのギター `someones-guitar` の間は消える） |
| まっ暗な中、早とちり | `in-the-dark` |
| 五週間を、二週間で | `at-work` |
| 四度目 | `arriving` |

環境音6つと、低い響き、心臓の音、画面の砂嵐、回る音、点火も Csound。ロケット、歓声、電話、水しぶき、ヘリコプター、ナット、揺れる水、金属のへこみ・きしみ・ぶつかり、スパナ、空気の音は LARM。頼んだ言葉に合うかを機械で比べ（`like.ts`）、使っている音は、夜の部屋の低いうなりを除いて全部合った。

## 読み手と、絵の見直し

- **台本の初見の読み手2人**：強い指摘は、お金の話の食い違い、八週間のわけ、「あの電話」が何か、の3つ。直した。難しい言葉と、出どころの断りの多さも直した。滑った笑いは無し。何が言いたい話かは、2人とも上の1文と同じに読んだ。
- **裏付けの確かめ2回**：1行ずつ出典を開いて確かめ、言い過ぎを直した（「一つだけ」「あと一回」「ナットを一つずつ」を外す、「と見られています」を付ける、など）。
- **初見で絵を見た人**：強い指摘は、笑って見える顔、せまく見えない機体の中、写っていない足首と扉、「五百人」に2人しかいない絵、へこみが白い面だけの絵。口角を下げた顔の値に変え、驚く表情を減らし、絵に無い物を語りから外した。

- **利用者の指摘（2026-12-26）**：飛行機の中で、人が胴体に突っ込んでいた。胴体の手前の面と、部屋の中央の立ち位置が、同じ線の上にあった。胴体のモデルを 0.5 m 壁側へ寄せ（`rocketbody` の版3）、体の中心から胴体まで約 0.5 m 空けた。台本、秒、音は変えていない。飛行機の3場面の24コマで、入り込みが無いことを見た。
- **利用者の指摘（2026-12-26）**：最後の場面で、女性社員がマスクの前ではなく、背中側に立つ。マスクは社員のいる側を向くのに、女性社員の行き先が、その奥の立ち位置だった。2人の行き先を入れ替え、向かい合って止まるようにした。延びた道は、マスクの歩きを `fast` にして埋めた。社員の後ろにマスクの頭が切れて写る1組は、2人を前から見る絵に替えた。

## 測った結果

| 値 | 結果 |
| --- | --- |
| 長さ（声と音を入れて） | 791.4秒（13分11秒） |
| 音の最大 | -2.3 dBFS。割れた所は0 |
| 声と、ほかの音の差 | いちばん小さい所で 11.8 dB（「ロケットが、空きかんのように、へこんでいきます」） |
| いちばん長い無言 | 4.7秒（引きずり出されてから、胴体が「どん」と鳴るまで）。5秒を超える所は無い |
| 「止まった」から「離れた！」まで | 5.0秒（話の中の5秒と同じ） |
| 話す人の顔が絵に入る割合 | 93%。残りは、マスク氏の「みんな、おめでとう」を、聞いた社員の顔で見せている所など。顔の高さの中央は、絵の29.8% |
| 声の読み | 118行を音で判定し、違った8行を、かなの読みを渡すか言い換えて録り直した（「下りる」「金づち」「開ければ」「けが人」「四度目」「スペースX」など）。最後の版は、違いが0行。文字起こしで「液」が「駅」になったので、「液体」に替えた |

共通の仕組み（`src/props/modelled/`）は、独立したレビューを1回受けて、3つ直した：軌道の絵が場面の途中で止まる、揺れるタンクが最後のキーで傾いたまま固まる、知らない種類の名前で全部の部品が重なって出る。

## 弱い所

- 上限の20場面を使い切っている。
- 発射台の煙は、丸いかたまりに見える。
- 機体の中は、暗い小さな部屋で見せている。本物は、人が立てない太さ。
- 若い社員の「困る」顔は、口の端がわずかに上がり、微笑んで見えることがある。
- シーハンが足首をつかむ手は、足に触れていない。足が引き出される動きは無く、次の組で外に出ている。
- 若い技術者たちの顔は想像。話した人のうち、顔を寄せるのはマスク氏と、名前の無い社員だけにした。
