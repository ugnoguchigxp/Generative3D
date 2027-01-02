# 3D映像を作る

原本は `works/<作品名>/main.json` とそこから読む JSON や素材で、[作品を JSON で書く](film-json.md)に書き方がある。台本も絵も音の一覧も JSON で作る（利用者の決定、2026-12-30）。コーディングエージェントがリポジトリの根から直接ビルドし、絵を見て手直しし、再生できる作品に仕上げる。作品のビルドと再生は Web アプリ、データベース、サーバーに依存しない。素材を探すときは[部品検索用の SQLite](catalog.md#sqlite-で部品を探す)も使える。制作中に音は鳴らない。

## シアターのエピソード

エピソードの制作・改稿・再開は、[film-drama](../.agents/skills/film-drama/SKILL.md) を最初に開く。本編は、原本をそろえ、共通プレーヤーで音付きの作品を開き、film-drama の手順で転機の前後を試写して仕上げる。制作・試写・検査では MP4 を生成しない。`film preview` と `film render` は使わず、`frame`、`contact`、HTML の再生とシークで確かめる。MP4 は、共通の再生画面の「動画出力」を押したときにだけ作る。

**再生画面は全作品で一つ。** エピソード一覧は [Web アプリ](../studio/README.md#教材動画を見る順番) にだけ置く。試写では制作コマンドが表示する作品リンクから共通の `verification-reports/theater/play.html` を開く。作品別の HTML やプレーヤーは作らない。台本 JSON も `works/` の映像も、[同じ画面](../scripts/play/page.html)と[操作部](../scripts/play/controls.ts)で再生する。前の場面、再生、次の場面、時刻、速さ、音、動画出力と「もう一度見る所」を共用する。映像は音を1本に合わせるので、音の切り替えは「音」1つになる。

- 映像は `bun run film page works/<作品名>/main.json`、台本は `bun scripts/sound.ts <作品名>` で再生データを更新する。表示されたリンクの末尾（`#film/<作品名>`、`#sound/<作品名>`）で作品を選ぶ。見本や試写用の `#sample/` は一覧には載らない。
- サーバーは不要。入口の隣の `film/` と `sound/` が作品データ、`assets/` が共通素材。同じ素材は内容でまとめ、選んだ作品に必要なものだけを読み込む。移動するときは `theater/` ごと扱う。
- 操作部や画面だけを直したら `bun run film page` が共通の入口だけを更新する。`bun run film page --all` で準備済みの映像をまとめて更新する。以前の出力がある場合は、そこに残る合成音と台本の録音も移行できる。プレーヤーの修正は共通の入口に反映し、各作品にコピーしない。

再生画面に渡す題名と、一覧に出す場面と行は、`works/<作品名>/episode.json` に [Episode 型](../film/episode.ts)の `episode` として書き出す。一覧では `title` の後ろに `about` が続くので、`about` には人名か題材だけを10字ほどで書き、あらすじは書かない。時刻表に章と行があれば `scenesOf(chapters, beats)` で足りる。`episode.json` がある作品を、シアターのエピソードとして扱う。

観客に答えを考えてもらう作品では、`episode` に `revealOnCue: true` を指定できる。「もう一度見る所」には再生位置までの場面名と台詞だけが並び、巻き戻すと先の行はまた隠れる。「先の台詞も表示」にチェックを入れると全行を読める。指定のない作品は初めから全行を表示する。

一行の途中に間がある場合は、その行に `opening: { text: "手の先が", until: 180.44 }` のように、先に読める部分と全文を見せる秒を指定する。台詞欄はその秒以降の最初のコマで全文に切り替わる。どちらの表示でも、押すと一行の頭から再生する。

口の動きを録音に合わせるときは、[voiceMotion](../src/play/speech.ts) に、ミックスで使う範囲に切った声だけのチャンネル列とサンプルレートを渡す。返ってきた `levels`（強弱と休み）と `shapes`（口形）を録音の長さと一緒に保存し、話者の `says` に `speechAt(台詞開始からの秒, 録音の秒数, levels, shapes)` を渡す。20ミリ秒ごとに声の周波数分布から口形を推定し、前後の形を混ぜて動かす。従来の `levels` だけでも開閉と休みは合う。声を差し替えたら測り直す。作品では [mix.ts](../scripts/film/mix.ts) が測って `lengths.json` に書く。[演技に渡す例](../works/eye-lens/acting.json)。

- 共通プレーヤーの「台詞字幕」は台詞と語りの表示を切り替える。題字、図のラベル、注釈、終幕の出典は表示される。`works/` の作品は表示するコマで、絵を描いたあとに台詞と語りを [drawDialogue](../film/caption.ts) に渡し、出典や注釈は同じファイルの `drawCaption` で描く。本文と必要な話者名を渡し、改行を指定する場合は行の配列を渡す。
- 始めの5秒は、全エピソード共通のポスター（左に主人公の顔、右に話の主役、上に2段の題字）。[film/poster.ts](../film/poster.ts) の `poster(renderer, { lead, main, under, who, feels })` を `create` で待ち、題の拍だけ、作品の canvas に主役を描いた後で `over(c, 秒, 進み)` を呼ぶ。`aside(camera, { eye, to, fov }, 進み)` は、`to` の物が題字の下に来るようにカメラを向ける。どんな描き方の作品にも重ねられる。題の人物は、表情の指定や配役時の笑い方にかかわらず口を閉じる。驚きは目と眉、笑顔は口角で見せる。作品で作ったかぶり物は `wears` に渡すと、主人公の頭に付く。題の言葉は `script.json` の `announced` に置き、`title` もそこから作る。0秒の絵から完成させ、前置きの後に題を出さない。決め方は [theater-title](../.claude/skills/theater-title/SKILL.md#8-works-の作品で作る)。
- 最後の声で話を結び、出典とこの作品で補ったことは、短い一文の字幕だけで伝える。`works/` の作品は台本の `credit` を字幕に渡す。台本 JSON は [終わりの静止](play.md#始めの題と終わりの静止) に合わせる。
- 映像の合成音 `verification-reports/film/<作品名>/mix.mp3` は [`bun scripts/film/mix.ts works/<作品名>`](film-json.md#声と音) が作る（[前からの36作](film-json.md#前からの36作の声と音)は別の命令）。音と映像の長さが 0.2 秒を超えて違えば止まる。`mix.mp3` が無いときは保存済みの音を引き継ぐ。初回に音が無ければ無音の試写になり、シアターの一覧には載らない。録音を変えたら改めて音を合わせ、作品データを更新する。
- [動画出力](../scripts/play/export.ts)で台詞字幕の焼き込みを選んで「書き出す」を押すと、再生が止まり、冒頭から映像と音声をブラウザー内で変換する。「台詞字幕を焼き込む」を外すと、台詞や語りのある作品で「MP4 を保存」と「日本語 SRT を保存」が出る。YouTube Studio には MP4 と、表示時刻を含む SRT を登録する。H.264 と AAC のエンコードに対応した Chrome で開く。
- `film preview` と `film render` は、シアター以外の映像を MP4 に書き出す。利用者に動画を頼まれたときだけ使い、制作・試写・検査では走らせない（利用者の決定、2026-12-31）。エピソードの台本（`scripts/play/tales/`）と、`episode.json` がある作品は、編集リストの素材にした場合もこの2つのコマンドでは書き出せない。`verification-reports/film/<作品名>/` と `verification-reports/sound/<作品名>/` にあるエピソードの試作にも同じ制約がかかる。

## 最初の1枚

`package.json` で指定した Bun と依存、Playwright の Chromium が必要。動画には H.264 と AAC を扱える FFmpeg、ffprobe も使う。初回は `bun install --frozen-lockfile`、必要なら `bun x playwright install chromium` を実行する。

```sh
bun run film guide
bun run film guide film-start
bun run film catalog things/mug
bun run film sample things/mug
bun run film validate examples/film/cup/main.json
bun run film frame examples/film/cup/main.json --at 1.5
```

`guide` は動画の実行環境と [19本の手引き](../.agents/skills/) の名前、説明、場所を返す。本文は必要なものだけ開く。`catalog` はファイル名、説明、エクスポートする名前から探し、利用例と使える操作を返す。ソースを読むだけで作品は実行しない。`sample` は対応する日用品と魔法の既存の撮影処理を使う。撮影時には自分で確認したソースを使う。

## 見本を作品にする

見本は、部品の使い方と見え方を試す物で、作品と同じ [JSON](film-json.md) で書いてある。写して始めるのは `cup` か `dna`。ほかは、似た効果や動きを使うときに、要る所を写す。

| 見本 | 試せること |
| --- | --- |
| [コーヒーのマグ](../examples/film/cup/main.json) | 3秒。物の生成、液面、影、移動するカメラ |
| [科学室のガラス器具](../examples/film/glassware/main.json) | 16秒。ビーカー、試薬瓶、三角フラスコと小瓶の液面、色、濁りと目盛り。[使い方](glassware.md) |
| [試験管と試験管立て](../examples/film/test-tubes/main.json) | 16秒。木製の6本立て、巻き縁と丸底、1本を抜いて傾ける動き、樹脂製の12本立てと空の台。[寸法と置き方](glassware.md#試験管と試験管立て) |
| [ビーカーから三角フラスコへ](../examples/film/pouring/main.json) | 10秒。水平を保つ液面、注ぎ口を離れた流れ、受け側の液量と注ぎ終わり。[別の器へ注ぐ](glassware.md#別の器へ注ぐ) |
| [天体模型](../examples/film/orrery/main.json) と [動き](../examples/film/orrery/motion.json) | 6秒。固定カメラ、蝶番、伸縮する支柱、親子の回転、ループ |
| [字幕と効果音](../examples/film/sound/main.json) | 天体模型に手元の音を重ねる |
| [黒板に書いていく](../examples/film/board/main.json) | 8秒。1画ずつ書く黒板、寄りのカメラ |
| [カット編集](../examples/film/edit/main.json) | 8秒。2素材の切り出しと連結 |
| [地震で揺れるカメラ](../examples/film/quake/main.json) | 8秒。同じ部屋を弱い・強い・激しいの3通りで撮り比べる |
| [海沿いを走る列車](../examples/film/train/main.json) | 15秒。着席、視線、表情、寄り、車窓、反射の比較 |
| [曲がる棚田](../examples/film/terraced-paddy/main.json) | 20秒。石門嵩山の写真を参考にした六段の石積み、水門と敷居だけの越流口 |

新しいフォルダーにマグの `main.json` を写す場合は、`examples/film/cup/` より1階層浅くなる。`../../../` を `../../` に直す。作品を公開パッケージの exports やメニューに登録する必要はない。

[Film の型](../film/types.ts) に合わせて duration を秒、fps を正の整数、size を幅と高さ、seed を整数で、`main.json` の `film` に書く。`create` でシーンと素材を準備し、Shot の `draw({frame, time})` でその瞬間の状態を作り、渡された renderer に描く。独自の合成結果は同じ寸法の canvas を返してもよい。`dispose` で作品が持つ形、材質、テクスチャーや描画先を解放する。レンダラーはホストが解放する。

- [物理計算した動き](physics.md#シアターで使う)は、MuJoCo の4輪車と Physika の剛体を共通の `physicsClip` で秒ごとに読み出す。
- [動き](../film/animation.ts) は秒から直接評価する。数値は `keyframes`、速度付きの軌道は `trajectory`、向きは `rotations`、繰り返しは `loop`。骨の局所回転を合成する `blendPose` とクリップを任意の秒で評価する `clipAt` の使い方は [film-animation](../.agents/skills/film-animation/SKILL.md) にある。
- [2人の格闘](../film/fighting/) は、腰、足、手の行き先を秒ごとに書いた表から、2人の全身を決める。18歳からの人だけで、子どもは断る。手首、足首、首は人の曲がる範囲に収まる。手や腰の行き先は相手の体の場所でも書けるので、襟や袖をつかむ、背中に乗せて運ぶ動きも作れる。柔道の5つの技（小内刈、大外刈、背負投、巴投げ、巴投げ返し）は [judo](../film/fighting/judo/)、11秒の打ち合い（よける、受ける、打たれてよろける、倒れる）は [bout](../film/fighting/bout/) にある。どちらも `look.ts` で、素の床の上の動きだけを見られる。書き方は [1つの技](../film/fighting/judo/kouchi.ts)、技の足し方は [2人の組み合わせ](../film/fighting/judo/pair.ts) の `Throw` を見る。書いた動きは [釣り合いの計算](../film/fighting/balance.ts) に通す。体重を足の上に戻し、組んだ相手に寄りかかる分、打たれて押される分、宙を飛ぶ間の落ち方も、腰の位置を直して合わせる。直す量が30cmを超える所は、足の置き場所か時間の書き方が合っていないので、表の方を直す。投げる前に相手の重心が足から外れているか（崩し）も含めて、`test/film-fighting.test.ts` が確かめる。
- [地震の揺れ](../film/quake.ts) は、できあがったカメラに後から重ねる。値の一覧は[下の表](#地震の揺れ)。
- 履歴のある動きには `simulation` の固定刻みを使える。初期状態は複製可能な値にし、速度や乱数の状態も含める。途中状態はこの実行のメモリー上で1秒ごとに保存する。
- [登場人物](../film/cast.ts) は作り手ごとにモデルを共有する。舞台座標の目標点と PersonNow を `pose` に渡す。目と首を別々に調べる手順は `bun run film guide film-acting`。
- [胸上の静止肖像](#胸上の静止肖像) は人物を楕円や好きな形の枠に収め、手紙や額に貼れる。
- 路面電車が走る場面では、[共通の車両](algorithms.md#路面電車tram)を `createSceneTrains("tram")` の `build()` で作る。先頭は +z、レールの上面は y = 0。線路と架線は舞台に固定し、レールの内側の間隔と架線の高さを `trainKinds.tram.tram` の `gauge` と `wireHeight` に合わせる。[夜の市電の作例](../works/current-of-light/props/town.json)。
- ファイルは `new URL("./scene.glb", import.meta.url)` のように相対パスの文字列リテラルで指定する。WebP やバイナリも同じ。Worker のエントリーは別に束ねる。入れ子の Worker は扱わない。ブラウザーにはビルド済みのファイルだけを渡す。
- [音](../film/audio.ts) は用意済みの音源を `sound` に渡し、Shot の audio に置く。字幕は Film の `subtitle` で表示中だけ文字列を返す。音が無い作品には音声トラックを付けない。

## 人物を馬に乗せる

[乗馬](../film/riding.ts) は、鞍を付けた馬と配役済みの演者を組にする。馬が首を動かすと、はみから握りまでの手綱が動く。姿勢と視線を決める手順は[映画で演者を乗せる](horses.md#映画で演者を乗せる)を参照。

## 人物を歩かせる

[walkMotion](../film/walking.ts) で移動を用意し、描く秒の姿勢を `cast` の `pose` に渡します。床の高さは `pose` に渡す舞台の `groundAt` から読みます。

```ts
import { walkMotion } from "../../film/walking";

// create で一度作り、draw では同じ経路を使う。
const walk = walkMotion("right-then-straight", {
    body: walker.actor.body,
    at: [0, 0], yaw: 0, from: 1, distance: 2.4,
});
walker.pose(walk.at(time), time, {});
```

| 指定 | 動き |
| --- | --- |
| `straight` | 正面に直進する |
| `curve-right`・`curve-left` | 正面へ歩き出し、歩きながら90度曲がる |
| `backward` | 正面を向いたまま、ゆっくり後退する |
| `right-then-straight`・`left-then-straight` | その場で向き直ってから直進する。`turnDegrees` で角度を指定でき、既定は90度 |
| `back-and-forth` | 正面へ歩き、折り返して元の位置と向きに戻る |

`distance` はメートルで、曲がる場合は角を丸める前の道のり、往復では片道の長さです。`walk.to` が動きの終わる秒です。7通りの動きは `test/film-walking.test.ts` が確かめます。

## 胸上の静止肖像

[台本のカメラ](play.md)で一人を胸から上まで撮る指定は `size: "chest"`。[portrait](../film/portrait.ts) は、同じ配役から、枠外が透明な小さな静止画を作る。[第9話の配役](../works/quantum-cat/acting.json)と[手紙への配置](../works/quantum-cat/ink.json)が使用例。

```ts
import { cast } from "../../film/cast";
import { portrait } from "../../film/portrait";
import roles from "./cast.json";

// 作品の create で、ほかの役と同じ作り手を使う。
const player = await cast();
const photo = portrait(renderer, player, roles.kai, {
    width: 400, height: 496, yaw: 0.27, background: 0xb0aeaa,
});
// 紙の CanvasRenderingContext2D に貼る。楕円の外は紙が残る。
pen.drawImage(photo, 80, 100, 200, 248);
```

`width` と `height` は画像のピクセル数、`yaw` はラジアン。人物の頭の位置と大きさから構図を決める。`shape` の既定は `"oval"`。同じ幅と高さなら円になる。`"rect"` で長方形に、画像と同じピクセル座標で作った `Path2D` を渡すと任意の形に切り抜ける。枠線と色調は貼る側で決める。撮影後は元の描画先に戻し、撮影用の人物と描画先を解放する。毎コマ作り直さず、返った Canvas を使い回す。

## 太陽系の天体を撮る

太陽・8惑星・月・木星の4衛星は[太陽系模型室の共通モデル](solar.md#作品で使う)を使います。[木星の月が、遅刻する](../works/late-moon/space.json)では軌道と望遠鏡で同じ木星と衛星を使い、[ヘリウム](../works/helium/stage.json)では太陽に赤いガスの弧を足して、手前を月が通ります。[はやぶさ](../works/hayabusa/models.json)、台座の付いた[地球儀](../works/atlantic/props.json)、[卓上の太陽系模型](../examples/film/orrery/main.json)も同じモデルを使います。

## 火星の野外と探査車

[film/mars](../film/mars/index.ts) の `marsOutdoors({ air, seed, lane, strewn, cut })` が、赤い砂、風の筋、ちりをかぶった石、遠くの山、空をまとめて作る。空気は `marsAirs` の `day`・`morning`・`evening`（夕日のまわりが青い）。`strewn` に[岩](avatar-parts.md#岩)の置き方、`free` に車が通るので石を置かない幅、`cut` に風が削ったとがった石の場所を渡す。`groundAt(x, z)` は石まで含めた高さ、`sandAt(x, z)` は砂だけの高さ。撮る前に `focus(場所, 半径)` で影を寄せる。

[film/rover](../film/rover/index.ts) の `curiosityRover({ wheels })` は、腕が関節で動くキュリオシティ。`stand({ at, yaw, ground, rolled, steered, look, arm })` に地面の高さを渡すと、六つの車輪が地面に付くように腕と車体が傾き、足回りの継ぎ目と軸の場所を返す。`wheels` に車輪ごとの傷（裂け目、ひび、へこみ、すり傷、折れた骨）を渡せる。車輪だけを大きく映すときは[同じ車輪](../film/rover/wheel.ts) `roverWheel(傷, { pixels })`、砂に残る跡は[足あと](../film/rover/tracks.ts) `track(地面, { x, from, to })`。

惑星と交信する直径34 m のアンテナは [film/antenna.ts](../film/antenna.ts) の `dishAntenna()`。`aim(向き, 高さ)` で空へ向ける。使用例は [works/six-wheels](../works/six-wheels/places.json)。

## 坑道を進みながら作る

[坑道の見本](../examples/film/mine/main.json)は直線の横坑を毎秒1.5 m 進む。[gallery](../film/mine/index.ts) に[断面の寸法](../film/mine/section.ts)と種を渡し、描くたびに `at(s)` で床中央に沿った距離を指定する。単位は m。横が x、上が y、進む向きが +z。

```ts
const mine = gallery({ through: true, reach: 16 }, 1878);
scene.add(mine.g);
function place(time: number) {
	const s = -6 + 1.5 * time;
	const origin = mine.at(s);
	camera.position.set(0, 1.5, s - origin);
	camera.lookAt(0, 1.35, s + 5 - origin);
}
```

距離が4 m の区間を越えると、遠くの区間を捨てて足りない分を作る。前後それぞれに `reach` 以上を保ち、16 m なら現在地を含めて最大9区間。カメラと一緒に、人物、荷車、灯りの z 座標からも戻り値の `origin` を引く。霧で奥を隠す距離は `reach` より手前にする。逆走や離れた時刻へのシークでも種と距離が同じなら同じ形に戻る。撮影後は `mine.dispose()` を呼ぶ。

`base` は床の内幅、`top` は梁の下の内幅、`height` は梁下の高さ。木枠の間隔は `spacing`、レールの中心間隔は `track`。柱の傾きと灯具の位置も連動する。`lamp(mine.values, 番号)` で灯具の x、y と距離 s を得る。

`through: true` なら距離に負の値も使える。既定では s = 0 に切羽があり、入口側へ延びる。[ベルニサール](../works/bernissart/mine.json)では第3引数に `(x, y, rough) => ({ z, light })` を渡し、粘土の凹凸 `rough` と化石の形から表面の位置と明るさを決める。`mine.face` は切羽の区間があるときだけ取得できる。

[坑道の説明](../catalog/film/mine/index.md)と[粘土の壁の説明](../catalog/film/mine/rock.md)に、それぞれ単独で置く例がある。本編では坑道に[つるはし（pickaxe）](../works/bernissart/pick.json)と[トロッコ（minecart）](../works/bernissart/haulage.json)を加え、[化石にかぶせる粘土](../works/bernissart/deposit.json)を掘る前と後で替える。

## 地震の揺れ

`quake` に値を渡し、描く直前にカメラを通す。小刻みな縦揺れで始まり、大きな揺れに変わって収まる。渡したカメラは書き換えないので、止まったカメラにも動くカメラにも使え、どの秒から描いても同じ絵になる。

```ts
const shake = quake({ seed, from: 2, lasts: 6, strength: 0.8 });
// three.js のカメラ
renderer.render(scene, shake.camera(camera, time));
// 舞台（src/stages）の視点
stage.draw(shake.seen(view, time), time, hour);
```

| 値 | 決めること | 省いたとき |
| --- | --- | --- |
| `seed` | 揺れ方の種。同じ値なら同じ揺れ | 必須 |
| `from`・`lasts` | 始まる秒と、収まるまでの秒数 | 0・必須 |
| `strength` | 全体の強さ。0で止まり、2で2倍 | 1（強い揺れ） |
| `rattles` | 大きな揺れの前の、小刻みな縦揺れの秒数。0ならすぐ大きく揺れる | `lasts` の15% |
| `grows`・`fades` | 大きくなる秒数と、収まっていく秒数。`rattles` との合計は `lasts` まで | 10%・40% |
| `hz` | 1秒に揺れるおよその回数。細かい揺れはこの約4倍まで速くなるので、4倍しても fps の半分に届かない値にする | 2.5 |
| `rough` | 大きな揺れに混ぜる細かい揺れの割合。0〜1 | 0.3 |
| `sway`・`heave` | 左右と上下に動く最大の距離（m）。被写体が数十 cm の寄りでは小さくする | 0.1・0.05 |
| `turn`・`roll` | 上下左右に振れる最大の角度と、横に傾く最大の角度（度） | 1.6・1.2 |

揺れるのはカメラだけで、つり下げた照明などは動かない。舞台の視点には傾きの欄が無いので、`seen` では `roll` が効かない。余震は、2つめの `quake` に1つめの結果を渡して重ねる。`at(time)` はその秒のずれを返すので、`inspect` に載せて確かめられる。

## 水槽と魚

[fish](../film/aquarium/fish.ts) がグッピーと大きな魚を、[tank](../film/aquarium/tank.ts) が水、石、水草、穴が2つあいた仕切り、餌入れを作る。画像もモデルのファイルも読まない。[見本](../examples/film/aquarium/main.json)は、群れが穴を抜けて餌へ向かう `tank`、川で大きな魚に会う `river`、寄りの `close` の3通り。

```ts
const water = tank({ rims: ["#318bd2", "#df604b"] });
const guppy = fish({ seed: 7, mark: "dots" });
const hunter = fish({ seed: 0, kind: "hunter" });
water.scene.add(guppy.root, hunter.root);
// draw では、秒から直接決める。
water.set(time, "river", { x: 1, z: 0.4, depth: 0.8 });
guppy.beat(time, 0.6);
renderer.render(water.scene, camera);
```

| 指定 | 決めること |
| --- | --- |
| `seed` | 魚では色味、斑点の位置、尾を振る拍のずれ。水槽では石と水草の並び |
| `kind`・`mark` | `hunter` は口先の長い大きな魚で、体長は同じなので `scale` で3倍ほどにする。グッピーは `dots`（尾の黒い2点）か `band`（細い帯）で見分けられる |
| `beat(秒, 速さ)` | 体と尾とひれの曲がり。速さは0〜1 |
| `set(秒, 場所, 影)` | `tank` は仕切りと餌入れのある水槽、`river` は石の増えた川。影は、大きな魚が近づいて暗くなる所と強さ |
| `passage(…)` | 群れの8匹が、仕切りに触れずに穴を抜けて餌へ向かう道 |

左の穴には扉 `door` が付いているので、両方を通すときは `visible` を切る。`dispose` は、`scene` に足した魚も一緒に片づける。

## DNA の二重らせんとゲノムの文字列

[8秒の見本](../examples/film/dna/main.json)では、表の中央の24文字をはしごにして、ねじり、ほどき、二本に開く。[模型](../film/dna.ts)は説明用で、原子や結合の配置を再現するものではない。台本 JSON の [letterwall](../catalog/props/letterwall.md) でも `does: "unwinds"` を指定すると、[同じ立体](../src/parts/dna/three.ts)から文字の列へ移れる。

- `genomePanel(値, 種)` と `dnaModel(値, 種)` は、[同じ計算](../src/algorithms/dna.ts)で片側の鎖を作る。`sequence` に A・C・G・T の文字列を渡す。省くと種と位置から架空の文字が決まる。`start` は先頭を0とする位置、`count` はそこから表示する文字数。種と位置をそろえると、長い配列の一部に寄っても文字が変わらない。
- 表は `columns` 列で折り返す。縦横とも128文字まで。色を付けたい区間を `mark` に `{ start, count }` で渡す。位置は元の配列の先頭から数える。立体にもこの区間を渡す。表の幅 `width` を列数で割ると1マスの幅になる。
- 立体は2〜512塩基対で、中心が原点、軸は +x。半径 `radius`、最初と最後の横棒の間隔 `span` は m。1回転の塩基対数 `pairsPerTurn` は4〜100、既定は10.5。
- `pose({ twist, angle, open })` で姿勢を決める。`twist` は0ではしご、1で二重らせん。`angle` は軸回りの角度（ラジアン）、`open` は対になる棒の先端どうしの距離（m）。`twist` と `angle` がともに0のとき、+z から見て上の塩基が表の文字と同じ順になり、下には対になる塩基が並ぶ。
- どちらも `object` を場面に加え、終わったら `dispose()` で片付ける。既に球と棒を描ける作品では [「消えたしわ」の例](../works/dna/helix.json) のように `drawDna` で同じ模型を描ける。

## 数を見せる道具

わり算とゼロの話のために作った、数の見せ方。`film/counting/` の1ファイルに1つずつあり、どれも `root` を場面に置き、`set(…)` に渡した値だけで絵が決まる。[見本](../examples/film/counting/main.json)は9通りで、`--takes six-by-two,five-by-nought,pocket,dust,sky,hills,doors,spill,things` と渡す。

| 部品 | 見せる物 |
| --- | --- |
| [reckoning](../film/counting/reckoning.ts) | 引き算をくり返す割り算の、秒ごとの残りと回数。割り切れれば止まり、0 で割ると止まらない。`until` で止めるボタンを押した秒を渡す |
| [machine](../film/counting/machine.ts) の `geared()`・`pocket()` | 歯車の計算機と、今の電卓。`geared` は `entry`（キーで入れた数）、`count`（引いた回数）、`main`（残り）、`beat`（一回のうちのどこか。体がふるえる）、`pressed`（押しているキー）、`carriage`（台のずれ）。キーは1〜9で、0 は上の窓にだけ出る。`pocket` は `shows(式, 答え)` |
| [dust](../film/counting/dust.ts) の `dustTable()` | 砂の板に、指でなぞった数と `÷`・`×`・`=`。`set(行, 何割まで書いたか)` が指先の場所を返すので、[書く手](../film/writing.ts)の `mark` に渡す |
| [sky](../film/counting/sky.ts) の `numberSky()` | 一つ一つが 0、1、2 … の星。数ごとの明るさを渡して消し、残した星を `swells` で太陽のようにふくらませる。数が読めるのは 0〜23 と `also` の数で、ほかは小さい点 |
| [hills](../film/counting/hills.ts) の `basketHills()` | 庭から丘をこえて地平線まで続く、空のかご。`set(いくつ見せるか)` |
| [doors](../film/counting/doors.ts) の `doorRow()` | 同じ札の戸の列。戸ごとに `open`・`turned`（札を裏返す）・`bulge`（中から押されてふくらむ） |
| [spill](../film/counting/spill.ts) の `spill()` | 戸からあふれる空のかごのなだれ。はじめに終わりまで計算して（360こで3秒ほど）、あとはどの秒でも直接描く。最後の一つが止まる秒は `stops.at`。`many` を増やしたり `long` を短くしたりして止まりきらない時は、`rests` が `false` になる |

形は [`calculator`・`dustboard`・`basket`・`door`](things.md) が作り、ここでは字、数字の輪、動きを足す。

## 1893年シカゴ万博の会場

[whiteCity](../src/stages/white-city/index.ts) は、名誉の中庭と会場の全景を作る舞台。ほかの舞台と同じ関数なので、`createGround(…)` の代わりに置ける。画像もモデルのファイルも読まず、コードは合わせて 110 KB に収める（[試験](../test/film-white-city.test.ts)）。[見本](../examples/film/white-city/main.json)は、空から見る `air`、テラスから見る `court`、夕方の `evening`、灯がともる `night` の4通り。

```ts
const stage = whiteCity(renderer, { seed: 1893, values: {}, name: "white-city" });
stage.resize(width, height, 1);
await stage.prepare(undefined, [hour]);
// 最後の Map が灯。0 で消え、1 で全部ともる。
stage.draw({ eye: [-24, 2.7, 22], to: [-22, 13, -60], fov: 48 }, time, hour, [], new Map([["lamps", 0.5]]));
```

| 所 | 決まり |
| --- | --- |
| 座標 | メートル。池の東の端の真ん中が原点で、−z が管理棟（西）、+x が製造・教養館（北） |
| 人が立つ所 | 池の東のテラス。z = 1〜40、x = ±45 が平らな石敷き。細かい影が落ちるのは原点から27 m まで |
| 後ろ | テラスから +z を見ると、48本の列柱廊とコロンブスの門、その先が湖 |
| 灯 | 軒、アーチ、ドーム、池の縁に並ぶ。値を上げると、管理棟から外へ順にともる |
| 光 | 昼の太陽は左（南）、夕日は管理棟の右に沈む |

[plan](../src/stages/white-city/plan.ts) が建物・池・岸の位置と大きさ、[halls](../src/stages/white-city/halls.ts) が中庭の館、[grounds](../src/stages/white-city/grounds.ts) が地面・像・噴水・橋・遠くの館、[kit](../src/stages/white-city/kit.ts) がくり返し使う形、[look](../src/stages/white-city/look.ts) が塗りと灯。通行人とゴンドラは遠くから見る形なので、寄りの人物は作品の側で立たせる。

## 古代ギリシャの船と小物

[film/ancient-greece](../film/ancient-greece) は、三十本の櫂の船、牢、迷宮、板の小屋と、手に持つ物を作る。画像もモデルのファイルも読まない。[見本](../examples/film/ancient-greece/main.json)は、船の `ships`、シラクサの岸壁に着けた `harbours`、小物の `props`、牢・迷宮・小屋の `rooms`、人物7人（ソクラテス、パイドン、クリトン、プルタルコス、テセウス、アリアドネ、ホッブズ）の `people` の5通りで、壁に映る影は[別の見本](../examples/film/ancient-greece/shadows.json)にある。

```ts
const world = sea(renderer, { level: 0 });
const ship = galley();
world.scene.add(ship.root);
// draw では、秒から直接決める。
ship.state(0); // ぬりたての船。state(1, 20) は、古い船の20個を新しい木に替えた姿
ship.sail("black", time);
ship.row(time * 0.4);
world.render(camera, time, "evening", { at: [0, 0, 0], half: 16 });
```

| 物 | 決まり |
| --- | --- |
| [船](../film/ancient-greece/galley.ts) | メートル。船首が +z、水面が y = 0。136個の木に分かれ、`state(使いこみ, 替えた数)` で1個ずつ新しくなり、`assemble(0〜1, 置き場所)` で組み上がる。小さな手形の板は、どちらも最後。陸に上げるときは `cradle` にのせ、`keelDepth` と台の高さだけ持ち上げる |
| [海と日の光](../film/ancient-greece/sea.ts) | 共通の海と空に、昼・くもり・夕方・夜の光を合わせる。[古代ギリシャの町](greek-town.md)を同じ場面に足せる。影は `half` メートルの四方に落ち、寄りでは小さくするとふちが細かい。日の向き `from`、強さ `power`、空の明るさ `soft`、水面の上げ下げ `tide` も、`at` と一緒にカットごとに渡せる |
| [牢](../film/ancient-greece/cell.ts) | 床の真ん中が原点。窓を通った日だけが床に落ち、`sunFor(x, z)` で落ちる所を選ぶ |
| [迷宮](../film/ancient-greece/maze.ts) | `way` が入口から奥の広間までの道、`walk` が角を丸めて歩く道。糸は `knot` に結ぶ |
| [壁の影](../film/ancient-greece/shadows.ts) | ミノタウロスとテセウスの争い。`set(進み, 秒, 横へのずれ)` |
| [小屋](../film/ancient-greece/shed.ts) | `stored(船)` が、136個の木の置き場所を返す |
| [小物](../film/ancient-greece/props.ts) | 巻物、字のある開いた巻物、開いた本、糸玉と糸、くじのつぼ、花輪、足かせと鎖、寝台、腰かけ、ともしび、板わたし、木づち、手形の額、赤んぼうのかご |

形と順は[試験](../test/film-ancient-greece.test.ts)で確かめる。

手を物に届かせるときは [film/arm/place.ts](../film/arm/place.ts) の `place(人, 置き方)` を、姿勢を付けた後に呼ぶ。

- `at` は触る点、`by` は触る所。`index`（人さし指の腹）、`two`（二本指の腹）、`pinch`（つまむ所）、`tip`（指先）、`palm`（手のひら）か、手の中の点。`fingers` と `palm` は指と手のひらの向き、`elbow` はひじの出る方。
- `shape` は手の形。[film/arm/shapes.ts](../film/arm/shapes.ts) の名前（`rest`・`open`・`flat`・`cup`・`point`・`two`・`pinch`・`rim`・`fist`・`hook`・`one`・`peace`・`three`・`four`）か、`[前の形, 次の形, 混ぜる割合]`。
- 触る点を先に守り、手首や前腕が人の曲がる範囲を出るときは、手の向きの方を譲る。大きく譲る頼み方は、手首がねじれて見えるので、反対の手にするか、`elbow` か立つ所を変える（`vinland` の幹と丸太に触れる手が例）。腕が届かなければ、足りない長さ（m）を `miss` で返す。`power` を0から1へ動かすと、元の姿勢から自然に移る。

動きは [film/arm/moves.ts](../film/arm/moves.ts) の関数を、`place(人, moved(置き方, 動き(秒)))` と重ねる。`pulse`（脈をとる）、`taps`（とんとんたたく）、`strokes`（なでる）、`lifts`（つまんで持ち上げる）、`turnsOver`（手のひらを返す）、`counts`（指で数える）、`beckons`（手招き）。秒だけで決まり、どの秒から描いても同じ手になる。見本は [examples/film/arms](../examples/film/arms/main.json)。

体を映さず手だけを出す寄りは、[film/arm/limb.ts](../film/arm/limb.ts) の `limbs()` か、机の上の縮尺に合わせた [film/workbench/hand.ts](../film/workbench/hand.ts) の `hands()` を使う。人物と同じ腕と袖で、面は寄り用に細かくなる。人物の手に大きく寄るカットでは、その人物に [film/arm/round.ts](../film/arm/round.ts) の `rounded` を1度だけ掛ける。手の太さや指の長さは、配役の `body` の[つまみ](../scripts/people/README.md#つまみ)で変える。

[film/reach.ts](../film/reach.ts) の `reach(人, { side, to, fingers, palm, curl, elbow, power })` は、手のひらの真ん中を `to` に運ぶだけの短い呼び方。中身は `place` と同じ。

映像の中で開く傘は、[film/umbrella.ts](../film/umbrella.ts) の `openingUmbrella(値)`。`open(0〜1)` で開き、`clear(頭の場所, 頭の丸さ)` が布と頭のすき間を返す（0より小さければ、布が頭に入っている）。雨の降る共通の舞台では、`shelter()` を `Standing` の `shelter` に渡すと、傘の下に雨や雪が描かれない（同時に4本まで）。同じ物の関数の値を、作り直さずに毎コマ動かすときは [film/shifting.ts](../film/shifting.ts) の `shifting(物の関数, 初めの値)` を使う。値を変えても角の数が変わらない物だけに使え、変われば例外で止まる。

字を書く人には [film/writing.ts](../film/writing.ts) の `writer(軸)` を持たせる。共有の「書く」動きで、親指と人さし指がペンをつまみ、もう片方の手が紙のふちを押さえる。`page` に紙のまんなか、机の高さ、書き始めてからの秒を渡し、`now(page)` を姿勢に足して `held(人)` を呼ぶ。4行で7.6秒。`linesBy(page)` が、書けた行と、その行のどこまで進んだかを返すので、紙の絵をそれに合わせる。縦書きのように、字の場所を作品が決めるときは、`page.mark` に紙のまんなかから見た筆先を渡し、`since` は6で止めておく。大人の腕が届くのは、紙のまんなかより3cm先まで。`writer(軸, { wide, deep })` に紙の大きさを渡すと、空いた手がそのふちを押さえる。書く手を `reach` で作らない。使用例は [works/ulugh-beg/people.json](../works/ulugh-beg/people.json)、縦書きは[宋の見本](../examples/film/song/main.json)。

動物を何頭も出す引きの画では、`createFilmAnimal` で作った動物を [src/animals/herd.ts](../src/animals/herd.ts) の `onGpu` に渡す。毛まで GPU で曲げるので、羊6頭でも毎秒24コマを満たす。まばたきと、しわの調整は無いので、顔に寄る画には `poseAt` をそのまま使う。使用例は [works/ulugh-beg/models.json](../works/ulugh-beg/models.json)。

小さな手漕ぎ舟を8つに切り分けた形は [film/cut-boat](../film/cut-boat/boat.ts) の `cutBoat("original" | "replacement")` にある。二組は同じ所で切れていて、1つずつ入れ替えられる。

## 宋の町と地層の模型

場所を作る関数は、どれも `scene` と、光の `air`、影の範囲の `focus` を返す。撮るときは [set.ts](../film/strata/set.ts) の `lens` の `shoot` に渡し、使い終えたら [kit.ts](../film/strata/kit.ts) の `letGo` で手放す。見本は、[宋の都・村・部屋](../examples/film/song/main.json)と[地層・大昔の土地・図](../examples/film/strata/main.json)。1秒に1か所ずつ映る。

| 物 | 決まり |
| --- | --- |
| [開封の水路](../film/song/kaifeng.ts)、[底の上がる川](../film/song/dike.ts)、[平野の村](../film/song/village.ts) | 川と村の家は、`kaifeng([土手, 村])` を待つと建つ。川の底は `set(高さ, 秒)`、村の煙は `smoke(秒)` |
| [荷を積む川舟](../film/song/cargo.ts)、[民家と店](../film/song/houses.ts) | 舟はへさきが +x、水の面が y = 0。帆柱 `mast` は隠せる |
| [書斎と役所](../film/song/study.ts)、[学び舎と本のページ](../film/song/school.ts) | 主の席は -z の側で、+z を向く。壁と窓だけなら `chamber` |
| [旅の宿と今の机](../film/song/bench.ts) | ろうで作った大地の模型がのる。`onDesk` が、模型の座標を机の上の場所に直す。今の机は `clear(true)` で布に替わる |
| [紙の柱](../film/song/tower.ts) | 1枚0.1ミリ、950年で1枚。`rise(高さ, 秒)` で伸び、となりに十階建てが立つ |
| [大地の断面](../film/strata/earth.ts) | 持ち上がり、削れ、沈み、泥、海を `State` で渡す。`NOW`・`SEVEN`・`EARLY`・`DINO`・`SEA` の間は `between` で混ぜる。暗い所に浮かべるなら [floating](../film/strata/ground.ts) |
| [山なみの地図](../film/strata/atlas.ts)、[段々の崖](../film/strata/ledge.ts)、[掘った土](../film/strata/drill.ts)、[石の竹の子の岸](../film/strata/bank.ts) | 崖の貝の場所は `at`。掘る深さは `sink(y, 秒)` |
| [沼と恐竜の林](../film/strata/oldland.ts)、[大昔の草木](../film/strata/plants.ts) | 草木は `planted` で並べ、`sway` で風になびく。恐竜は `roam(秒)`。秒を減らすと後ろへ歩く |
| [虫めがねと地層の柱](../film/strata/cards.ts)、[粒と砂時計](../film/strata/clock.ts) | Canvas に描く図。花粉・胞子・藻、火山灰、ウランと鉛の割合 |

## 作品をまたいで使う物

水田・畑は[共用の田畑](../catalog/film/farmland/field.md)で作る。棚田なら[段ごとの高低差と輪郭](../catalog/film/farmland/terraces.md)を指定し、水を送る場面では[用水路と水門](../catalog/film/farmland/irrigation.md)を組み合わせる。手持ちの作物モデルを使う場合も、作付けの位置は共用の列から取る。

| 作品の作例 | 共用部品の使い方 |
| --- | --- |
| [二つの署名　八田與一と嘉南大圳](../works/chianan/farming.json) | 畦を共有する輪作、水深が変わる田、サトウキビと甘藷の畑 |
| [布田保之助と通潤橋](../works/tsujun-bridge/seedlings.json) | 乾いた畑から水田へ。水口の近くは反射と波を描く。[谷側から見上げる棚田](../works/tsujun-bridge/ravine.json)も共用 |
| [空気からパンを作る](../works/bread/forms.json) | 麦の模型を共用の畝と作付け位置に合わせる |
| [大さじ一杯の、ぼくら](../works/spoonful/props.json) | 農道を挟む二枚の畑にトウモロコシの列を置く |
| [気持ちの名札を、はがしたら](../works/name-tags/garden.json) | 雨の道の脇に畝を並べる |

2つ以上の作品が使うコードは `film/` に置く。台詞、時刻表、配役は作品のフォルダに残す。

[漫画の効果線を出す](comic.md)には、顔に追従する気づき、接点を示す衝撃線、集中線を指定フレームに重ねる方法と、三つの強さを比べる見本がある。

| 場所 | ある物 | 使っている作品 |
| --- | --- | --- |
| [film/strata](../film/strata) | 地層と海の場所。貝の帯がある崖 `cliff`、浅い海の底 `seabed`、黄土の谷 `gorge`、崖から海への飛行 `flight`、しわになる布 `cloth`、巻き貝と化石 `shell`。どれも `kit`（形と塗り）と `set`（空と光）で作る。[ほかの模型](#宋の町と地層の模型) | `not-one-step` |
| [film/song](../film/song) | 宋の時代の机・椅子・筆・硯・本 `desk`、かぶりもの `caps`、旅の馬 `rider`。[町と部屋](#宋の町と地層の模型) | `not-one-step` |
| [film/iguanodon](../film/iguanodon) | イグアノドンの骨格 `skeleton` と、生きた姿 `animal`、足の運び `stride` | `bernissart`、`not-one-step` |
| [film/workbench](../film/workbench) | 机の上の模型の材質・光・形 `kit` と、模型を指す手 `hand`。人物が字を書く所には使わず、[writing](../film/writing.ts) を使う | `carry-the-one`、`ai-history` |
| [film/open-sea](../film/open-sea) | 外洋の海と空 `ocean`。沖の波 `offshore`、岸の波 `surf`、櫂のまわりの波 `rowing` を合わせる | `vinland`、`longship` |
| [film/workshop.ts](../film/workshop.ts) | 木目と石の質感を付けて、室内の家具や小物を組む道具 | `perspective` |
| [film/moving-day.ts](../film/moving-day.ts) | `workshop` で組む引っ越しの朝の小物。二つに割れるパン `halfRoll`、パン屋の紙袋 `breadBag`、箱型の共通車種 `truck` の両側に屋号を入れた[引っ越し車 `movingTruck`](../catalog/film/moving-day.md)（車も個別に `dispose`）、ねじ回し `screwdriver`。[見本](../examples/film/moving-day/main.json) | 今はない |
| [film/mars](../film/mars)、[film/rover](../film/rover)、[film/antenna.ts](../film/antenna.ts) | [火星の野外、動く探査車とその車輪、交信のアンテナ](#火星の野外と探査車) | `six-wheels` |
| [film/gallop.ts](../film/gallop.ts) | 襲歩の一周の長さと、四つの脚が着く時 | `horse-in-motion`、`vinland` |
| [film/company.ts](../film/company.ts) | 配役、声の行、かぶりものを渡すと、姿勢・視線・口・手を秒から決める | `not-one-step` |
| [film/western](../film/western) | 西部の大通りで、対峙、腰元への手、小道具の提示と回転、収納の秒を組む | [西部劇の演技見本](../works/western/README.md) |
| [film/staged.ts](../film/staged.ts) | 共通の舞台（部屋、船の甲板など）を `strata` のカメラで撮る場所にする。原点の位置と向きは `at`・`turn`、足す灯りは `sky` に `{ at, colour, dark }` で渡す。人と物は、ほかの場所と使い回さない | `uphill-boat` |
| [film/jointed.ts](../film/jointed.ts)、[film/engraved.ts](../film/engraved.ts) | [名前のある物](things.md)を、材料の肌を付けて置き、動く所を `turn` で回す。石に彫った字は `engraved` | `uphill-boat` |
| [film/stillwater.ts](../film/stillwater.ts) | しずかな水面。空と岸がうつり、船の波と流れを足せる。うつす画をもう一度描くので、見える水面は1枚か2枚にする | `uphill-boat` |
| [film/rope.ts](../film/rope.ts)、[film/current.ts](../film/current.ts) | よったロープと、線を走る電気・管を落ちる水 | `uphill-boat` |
| [film/old-street.ts](../film/old-street.ts) | 町家の通り。店先の戸を一枚ずつ開け閉めする | `uphill-boat` |
| [film/light-herd.ts](../film/light-herd.ts) | 光でできた馬の群れ。「馬 何頭ぶん」を見せる | `uphill-boat` |
| [src/parts/trees/grove.ts](../src/parts/trees/grove.ts) | 並木や林を、花・若葉・紅葉・冬の枝に替えて置く | `uphill-boat` |
| [film/ease.ts](../film/ease.ts) | 秒から0〜1の進みを出す計算 | `not-one-step` |

## 候補を比べて書き出す

```sh
work=examples/film/train/main.json
bun run film contact "$work" --every 1 --last --width 960
bun run film contact "$work" --at 5,6.8,7.5,9 --takes off,soft,strong
bun run film inspect "$work" --at 7.5 --json
# 動画を頼まれたときだけ
bun run film preview "$work" --from 5 --to 10
bun run film render "$work"
```

候補は `export const takes = { off: shot(0), soft: shot(0.2), strong: shot(0.6) }` のように同じ寸法、fps、コマ数の Film を用意する。`--take soft` で1つを選べる。列車の既定値は `export default takes.soft`。`contact` は行に候補、列に時刻を並べて最大12枚ずつに分け、ラベルの無い各原画も残す。

`validate` は型、ビルド、基本設定、作品が定義した検査、描画準備を確認する。実際のシェーダーと構図は `frame` で確かめる。`inspect` でも同じ WebP を出す。Shot の `inspect()` で JSON にできる観測値を返せる。列車では演出の指定を declared、カメラと実際の関節の投影位置を measured に記録する。瞳の向きや遮蔽率は関節の座標だけでは決められないため、未取得の理由を返す。

[時刻の変換](../scripts/film/clock.ts) は0始まりで、総コマ数は `ceil(duration × fps)`。`--at` はその時刻を含むコマで、終端を含まない。最終コマは `--last`。`--from` と `--to` は各境界以上の最初のコマに切り上げ、終端を含めない。30 fps の5〜10秒は150〜299番、7.5秒は225番。`preview` は既定で幅と高さが半分、`render` は原寸。`--width` を付けると縦横比を保って高さを偶数に丸める。MP4 は幅と高さの両方を偶数にする。

## 台本、カット編集、再開

```sh
bun run film frame scripts/play/morning-coffee.json --at 7.5
# 動画を頼まれたときだけ
bun run film preview scripts/play/two-rooms.json --from 7 --to 8.5 --width 640
bun run film render examples/film/edit/main.json --cache
```

既存の台本は JSON を直接指定する。[接続処理](../film/play.ts) は全体の時刻表を保持する。状態だけ使うなら `script`、既存の絵ごと使うなら `play` を呼ぶ。CLI は音の棚の効果音と BGM を付ける。声の名前を書いた台本は、声が無いのでエラーを返す。

Edit の cuts に名前、編集ファイルからの相対パス、使うコマ数を並べる。素材内の開始コマ offset と候補 take は任意。同じ寸法と fps の Film と台本を使える。入れ子の編集リストには対応しない。撮影では指定区間に必要な素材を順に読み、検査時は全カットを準備する。音のある素材は全体の合成結果から区間を切り出す。コマ n の境界は `floor(n × 48000 / fps)` 番目のサンプル。音声はステレオで、無音のカットも尺を保つ。

`--cache` は再現可能な作品にだけ付ける。生成されたコードと同梱素材の内容、候補、寸法、実行環境ごとに圧縮前の画素を可逆圧縮し、観測値と一緒にコマ単位で保存する。中断後は同じ命令で再開する。変更した依存を含む素材は描き直す。音の合成と動画の符号化は毎回行う。時刻や環境による外部の状態が絵に影響する場合は `--cache` を外す。`verification-reports/film/.cache/` に保存し、掃除（`bun scripts/clean.ts --yes`）をするまで残る。

## 検査と結果

`verification-reports/film/<作品>/<実行番号>/` に WebP、MP4、`report.json` が入る。進捗は標準エラー、`--json` なら標準出力に報告を返す。終了コードでも成否が分かる。ffprobe で動画形式、寸法、尺、コマ数、音声を照合し、全編を復号した後で完成名にする。

報告の replay は引数の配列。作業中のソースを使うので、新しい版から過去の絵を完全に再現できるとは限らない。sources はビルドした内容のハッシュと所要時間、metrics は準備・描画・圧縮転送・再利用の集計。peakRssBytes はコマを読む際に観測した Bun プロセスの常駐メモリー最大値で、ブラウザーや GPU は含まない。`images` は原画ごとの時刻、元のカットとコマ、描画回数、三角形数、状態を持つ。失敗時は stage、error と該当する frame を見る。

Bun 側の入口は [runFilm](../scripts/film/run.ts)。繰り返し観測する場合は [openFilm](../scripts/film/session.ts) で開き、`try / finally` で `dispose` する。[ブラウザー試験](../browser/film-page.ts) が直接描画と通し描画、音、差分出力の比較例。`bun run test:browser browser/film.spec.ts` で実行できる。

## 映像の回帰検査

[登録表](../test/fixtures/film-regression/index.json)が指すコミットと作業中の入力を別々の場所へ展開し、同じマシンの消音した Chromium で撮影する。単独の Film が対象。「はやぶさ」「量子猫」「火星の車輪」「パスカル」「海沿いの列車」の各10場面を[作品ごとの定義](../test/fixtures/film-regression/v1/)に置く。音声、共通プレーヤーの操作、未登録のコマは対象外。

```sh
bun run verify test/film-regression.test.ts test/film-regression-motion.test.ts
FILM_CALIBRATE=1 bun run test:browser browser/film-regression.spec.ts
FILM_CASE=hayabusa.engine-choice bun run test:browser browser/film-regression.spec.ts
bun run test:browser browser/film-regression.spec.ts
FILM_ALL=1 bun run test:browser browser/film-regression.spec.ts
```

- 最初の行は描画を伴わない。時刻・画素・対象の選び方と、木箱を渡して開く動作を検査する。手の検査では、把持中の手のひらのずれが1 cm以上、歩いていないときの手首の移動が1/24秒で3.5 cm超なら失敗する。役、動作、左右、秒、距離は `verification-reports/film-regression/hands-*.json` に残る。
- `FILM_CALIBRATE=1` は作業版の「はやぶさ」だけを3回撮影する。台詞5-8の発声終了から5-9の発声終了直前まで、丸と字幕の有無を毎コマ検査する。1コマだけの早出しや消失を圧縮前の画素で再現し、検出を確かめる。基準との比較は行わない。
- `FILM_CASE` は登録IDを一つ指定する。指定なしでは基準と作業版でビルドの入力を調べ、変更した素材を使う作品を選ぶ。未追跡とステージ済みも選択に使い、撮影するのは作業ファイルの内容。影響不明なら全件、参照のない説明文だけなら対象なし。`FILM_ALL=1` は常に全件。
- 通常は手元の履歴と準備済みの `node_modules` を使う。検査中にインストールや履歴の取得は行わない。入力をコミットで固定して再現する場合だけ、`FILM_COMMIT` に40桁のIDを指定する。この場合、未コミットの作品は撮影しない。

`FILM_CASE`、`FILM_ALL`、`FILM_MIGRATE`、`FILM_CALIBRATE` は併用できない。校正では `FILM_COMMIT` も指定できない。場面の絞り込みには `FILM_CASE` を使う。Playwright の `--grep` などで一部の試験を除いても検査予定は変わらない。予定した場面を撮影しなかった場合は `incomplete` で終了し、`missing` に未撮影の場面、`unexpected` に重複や予定外の場面を記録する。

### 結果の読み方

端末に表示される `verification-reports/film-regression/<実行番号>/report.json` で対象、選定理由、両版の識別値、環境、時間、件数と再実行の命令を見る。`results[].file` から個々の `case.json` を開く。`referenceInvalid` が `true` の場面は基準側にも問題がある。作業版が `failed` でも、今回の変更で生じたかどうかは両版の `issues` を見て判断する。作品の `base` と `work` のそれぞれに代表画像の一覧がある。差がある場合は場面の比較表と前後の絵を見る。

| 記録 | 判断 |
|---|---|
| `ok` | 演出条件を満たし、代表時点の全画面・区画・指定領域の差が許容内。画像の完全一致は `exact`、許容内の差は `within` |
| `review` | 画像差または不確かな観測。台本と絵を見比べる |
| `failed` | 作業版で演出条件、描画、再現性のいずれかに違反 |
| `invalid` | 正常な比較が成立しない。基準、入力、必須の観測値などを調べる |

通常検査は `state` が `complete` で対象がすべて `ok` のとき合格。`no-target` は対象なし。`running`、`incomplete`、`stale` は未完了または入力の変更があった実行として扱う。合格件数には足さない。校正の `complete` は3回の再現と故障例の検出を確認したことを示す。

### 意図して構図や演出を変えるとき

1. 旧定義を残し、同じ登録表の隣に新しい版のディレクトリを作る。作品の入口、時刻、領域、意図を更新する。座標は960×540の左上原点。検査を通すために許容値を広げない。
2. 例えば `FILM_MIGRATE=v2 bun run test:browser browser/film-regression.spec.ts` で旧版は旧定義、作業版は新定義で全件を調べる。旧版のロックファイルが異なる移行では、旧版用の依存を準備したルートを `FILM_BASE_DEPS` に指定する。移行結果 `migration` は確認資料で、通常検査の合格にはならない。
3. 追加・削除を含む定義の差、両版の絵、変更の理由を照合する。候補コミットを `FILM_COMMIT` で固定して確認し、承認後にだけ `baseCommit`、`suite`、`hash` を更新する。新しいハッシュは移行報告の `proposal.hash` にある。試験は登録表を書き換えない。採用後に `FILM_ALL=1` で再検査する。
