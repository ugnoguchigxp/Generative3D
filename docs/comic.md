# 漫画の効果線と漫符を出す

検索用の説明とコード例は、[動きに合わせて気づき・衝撃・集中線を出す](../catalog/film/comic/index.md)場合と、[一枚絵に集中線を重ねる](../catalog/parts/comic/index.md)場合に分けている。`bun scripts/search.ts find "漫画 効果線" "汗 漫符"` で探せる。

[見本](../examples/film/comic/main.json)では、フクロウが星に気づくところ、星が呼び鈴に当たる瞬間、止まった星へ視線を戻すところに、それぞれ8、6、12フレームだけ線を出す。次の命令で、上から効果なし、控えめ、強めの順に同じ3枚を比べられる。

~~~sh
bun run film contact examples/film/comic/main.json --at 1,3,5 --takes off,soft,strong
~~~

## 作品に入れる

[comicTrack](../film/comic/index.ts) に、対象の名前と効果を出す時刻を渡す。作るのは作品の準備時に一度。描くときは、作品の絵ができた Canvas と、そのフレームでの対象の位置を渡す。字幕や目を守るには、その範囲も渡す。

~~~ts
import { comicTrack } from "../../film/comic";

const effects = comicTrack({
  version: 1, seed: 73,
  style: { paint: { ink: "#ffe9af", rim: "#442637" }, rim: 0.001 },
  cues: [
    { id: "see", recipe: "notice", target: "temple",
      from: 20, until: 28, enter: 2, leave: 2, size: 0.105, set: { width: 0.015 } },
    { id: "hit", recipe: "impact", target: "pin",
      from: 70, until: 76, enter: 2, leave: 2, size: 0.15, set: { width: 0.013 } },
    { id: "find", recipe: "focus", target: "pin",
      from: 116, until: 128, hole: [0.145, 0.14],
      tracks: { reach: [[0, 0.4], [0.3, 0.9], [1, 0.9]] } },
  ],
});

function overlay(c: CanvasRenderingContext2D, frame: number) {
  return effects.draw(c, frame, {
    temple: { at: [-0.15, 0.20], face: [-0.31, 0.09] },
    pin: { at: [0.31, 0.076] },
  }, [
    { id: "eyes", kind: "ellipse", at: [-0.31, 0.09], radii: [0.2, 0.15] },
    { id: "words", kind: "rect", at: [0, -0.38], wide: 0.46, high: 0.09 },
  ]);
}
~~~

紙は標準で幅1.6、高さ0.9 m。中心が原点、右が +x、上が +y。角度は右から反時計回りのラジアン。紙を縦横比のまま Canvas の中央に合わせる。フル HD では0.001 m が1.2 px。三次元の点はカメラの行列を更新した後、同じ縦横比で `projected(camera, worldPoint)` を使う。視野外は `null`。遮蔽は作品側で調べ、隠れた対象に `null` か `hidden: true` を渡す。

| 演出 | 初期値 | 位置と大きさ |
| --- | --- | --- |
| `notice` 気づき | 3本、開き1.05 | 顔の中心 `face` からこめかみ `at` へ向ける。方向を指定する場合は `set.aim`。外半径 `size` の32%を空ける |
| `impact` 衝撃 | 7本、上向き、開き2.4 | 接点から長短交互。外半径 `size` の25%を空ける |
| `focus` 集中線 | 24束に各3本 | 枠から中心へ引き、`hole` に指定した横と縦の半径を空ける |

表示区間は `from` から `until` の直前まで。フレーム番号は0始まり。`enter` で長さと濃さが増し、`leave` で薄くなる。省くと即座に出入りする。再生の履歴に依存せず、フレーム番号からその時点の値を求める。

## 値を調整する

- 位置と形は `set` で上書きする。`groups` が束数、`perGroup` が束内の本数。`span` が扇の幅、`gap` が束間の空きの割合。`spacing: "arc"` は楕円の弧長を基準に並べる。
- 太さは `width` と作品全体の `style.widthScale` の積。`taper` は中心側と外側の端の太さの倍率。`[0, 1]` で内側だけ、`[0, 0]` で両端を尖らせる。`power` で途中のふくらみを変える。片側の縁幅は `rim` で指定し、線幅の半分まで。縁の色は `paint.rim`。
- `reach` は引ける範囲のうち使う割合、`grow` はそこから伸ばす割合。`vary` は長さ、`jitter` は角度、`rough` は中心線の横ぶれを調整する。種と ID が同じなら、ほかの項目を増やしても乱れ方は同じ。
- `reach`、`grow`、`density`、`opacity`、`width` は `tracks` で動かせる。各点を [区間内の進み, 値] で表し、進み0から1まで昇順に並べる。既定は線形補間。`exponent` を −4〜4 で指定すると負は減速、正は加速する。`set` と同じ項目は指定できない。
- 保護範囲は矩形、楕円、凸多角形（`kind: "polygon", points: [...]`）。フル HD 換算で1 px 以上の余白を加える。衝撃線と集中線は横切った所だけを抜く。気づきは欠けるとき全体を隠す。

## 流線、動線、震え線

| 演出 | 値と動き |
| --- | --- |
| `speed` 流線 | `band` の幅に起点を並べ、`set.aim` の方向へ平行に引く。長さは `size` と `reach` で決める。中心の `at` は線の先端が並ぶ側 |
| `trail` 動線 | 対象の `trail` に、古い順の `points` と `opacity` を渡す。新しい端を弧長で `clearance` だけ戻すと、物の後端に隙間が残る。束にするなら `band` と `set.groups`・`set.perGroup` を指定 |
| `shiver` 震え線 | 対象の外に `radii` と `set.span` で短い楕円弧を並べる。`amplitude` は線幅に対する横ぶれの割合。キューの `shake: { amplitude, hz, phase }` で弧を時間とともに出入りさせる。距離は m、振動数は Hz。対象の位置はそのまま |

`motionTrail(camera, frame, read, { samples: 8, linger: 0 })` は、`read(frame)` が返す世界座標 `at` とカット ID `cut` から動線を作る。そのフレームのカメラを確定してから呼ぶ。紙の寸法を変えるときは `page` も渡す。各点のカメラは現在の一台にそろう。

- 欠損、画面外、別カット、`hidden: true`、`jump: true` の向こうまで軌跡をつながない。
- 停止の最初のフレームを `stopped` に入れ、止まっている間は同じ値を返す。動き直す区間の起点を `restart: true` で指定できる。省いたときは隣接フレームの世界座標の差が0.000001 m以下かを調べる。
- `linger` は0〜8フレーム。既定では停止した瞬間に消える。3なら停止直前の軌跡を不透明度1、2/3、1/3で残す。再始動や遮蔽をまたぐときはその時点で消える。
- `samples` は2〜16。手元が映る範囲や球の後端を見せたいときは、`reserved` にその範囲も渡す。

[球の見本](../examples/film/comic/motion.json)は同じ動きを固定、追従、回り込みで撮り、停止時にだけ震え線も出す。

球と漫符の見本を通しで見るには、`bun run film page examples/film/comic-motion/main.json` が表示する共通プレーヤーの `#sample/comic-motion` を開く。

~~~sh
bun run film contact examples/film/comic/motion.json --at 0.75,1.5,2.2917,2.9583,3.6667,3.9167 --takes off,soft,follow,orbit,linger --width 960
~~~

## 漫符の形と置き場所

| `recipe` | 主な `shape` の値 |
| --- | --- |
| `sweat` 汗、`tear` 涙 | `spread` 張り出し、`bulge` 膨らみ、`skew` 先端のずれ。キューの `fall` で落ちる距離 |
| `anger` 怒り | `gap` 中心の空き、`bend` 弧の曲がり |
| `star` きらめき | `tips` 先端数、`inner` 内外比、`aspect` 縦横比、`bend` 辺のへこみ |
| `gloom` 落胆、青ざめ | `set.aim`、`set.groups`、`set.vary` で並ぶ向き、本数、長短を調整 |
| `dizzy` めまい、混乱 | `turns` 渦の巻き数、`stars` を1〜8にすると楕円に星を並べる。`phase` は位相、`aspect` は縦横比 |
| `question` 疑問、`exclaim` 驚き | `dot` 点の半径、`gap` 線と点の間隔。疑問は `bend` で曲がりを変える |

`size` は基準の高さ、`set.aim` は回転、`mirror: true` は回転前の左右反転。値の多くは `size` に対する割合で指定する。線のある漫符は `set.width`、面で作る漫符は形の値と `set.rim` で太さや縁を調整できる。

画面上の位置を渡すには `target.at`、そこから決まった距離を離すにはキューの `offset: [x, y]` を使う。向きと距離を選ぶ場合は、全フレームの対象と保護範囲を返す関数を `prepare` に渡す。

~~~ts
const placed = comicTrack({
  version: 1, seed: 73,
  cues: [
    { id: "drop", recipe: "sweat", target: "head",
      from: 20, until: 38, size: 0.13, fall: 0.018, sides: ["top-right", "right"] },
    { id: "doubt", recipe: "question", target: "head",
      from: 26, until: 50, size: 0.14, sides: ["top-right", "top-left"] },
  ],
}).prepare((frame) => {
  const [x, y] = headAt(frame);
  return {
    targets: { head: { at: [x, y], radii: [0.08, 0.1] } },
    reserved: [
      { id: "face", kind: "ellipse", at: [x, y], radii: [0.08, 0.1] },
      { id: "caption", kind: "rect", at: [0, -0.38], wide: 1.6, high: 0.09 },
    ],
  };
});
~~~

`placed.at` と `placed.draw` にも描画時の対象と保護範囲を渡す。近い位置と遠い位置を全フレームで確認し、選んだ向きと距離を区間中に固定する。表は `placements` で採用位置と候補の除外理由を返す。保護範囲は漫符の輪郭と照合し、漫符同士は外接矩形で重なりを調べる。双方に `overlap: "decoration"` がある場合は、希望順の次に重なりの最大面積、合計面積を比べる。置けなければ `noPlacement`、`sides` を指定して準備していなければ `unprepared`。

~~~sh
bun run film contact examples/film/comic/marks.json --at 1.5 --takes off,fine,standard,bold,stars --width 960
~~~

## 結果を調べる

`effects.at(frame, targets, reserved)` は描画をせず、`draw` と同じ展開後の `items` と計算結果を返す。入力の誤りは例外になる。画面外、方向が取れない、ほかの物で隠れるなど、その時刻だけの事情は `issues` に入る。1項目512本、1枚合計1024本まで。配置は1項目16候補、1組3項目、準備1回につき延べ16,384組と65,536候補フレームまで。合計や輪郭の上限を超えるときは全体を空にし、`budgetExceeded` に実数と上限を記す。

計算だけを使う入口は [comic(値, 種)](../src/algorithms/comic.ts)。`paths` は切り抜き前の中心線、`fills` は縁と塗りの面。汗や星などの塗りだけの形は `fills` に入る。一本が分断されても `visible` は一本と数える。面だけを [drawComic](../src/parts/comic/index.ts) で描ける。いずれもリポジトリ内の制作向け。
