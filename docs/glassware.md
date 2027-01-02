# 科学室のガラス器具

[ガラス器具の見本](../examples/film/glassware/main.json)は、0秒で4つの器、2〜6秒で空から最後の目盛りまで、6秒で斜め上から、8秒でビーカーの注ぎ口、10秒で空の小瓶の底、12秒で同じ液を100 mLずつ入れた3つの器を映す。

```sh
bun run film contact examples/film/glassware/main.json --at 0,2,2.5,4,6,8,10.75,12
```

## 作品から使う

作品から [glassware](../film/glassware/index.ts) を読み込む。JSON の作品では、同じファイルと名前を `needs` に、呼び出しを `do` に書く（[書き方](film-json.md)）。次は呼び出しの例。長さは m、量は mL。正面は +z、上は +y、原点は底が台に接する高さの中心。ビーカーの注ぎ口は −x 側にある。

```ts
import { glassware } from "../../film/glassware";

// create で置く。高さ 80 cm の実験台。
const flask = glassware("flask", { capacityMl: 250 });
flask.root.position.y = 0.8;
scene.add(flask.root);

// draw で、時刻に応じて 0〜100 mL を指定する。
const y = flask.set(Math.min(100, time * 25), {
    color: 0x308eab,
    opacity: 0.71,
    cloudiness: 0.1,
});

// 使い終えたら作品の dispose で呼ぶ。
flask.dispose();
```

| 種類 | 既定の上限 | 形 |
| --- | ---: | --- |
| `beaker` | 250 mL | 口縁の一部を伸ばしたビーカー |
| `bottle` | 250 mL | 肩の丸い広口の試薬瓶。コルク栓付き |
| `flask` | 250 mL | 首の細い三角フラスコ |
| `vial` | 50 mL | 小瓶。コルク栓付き |
| `testTube` | 20 mL | 丸底の試験管。巻き縁または平口。押し込み式のキャップを選べる |

- `capacityMl` は最後の目盛りの量。1〜10,000 の範囲で器全体を相似に拡大縮小する。ガラスは `glass: "clear"` または `"amber"`。目盛りは `graduations: false` で消える。栓は `stoppered: false` で隠せる。瓶の `stopper` は動かせる別部品。
- `set(ml, 見え方)` は空の 0 から `capacityMl` まで。立てた器では、器の原点から測った中央の液面の高さを返す。空のときは内底の高さ。見え方は毎回指定する。省くと淡い水色、`opacity`（不透明度）は 0.14、`cloudiness`（濁り）は 0。どちらも 0〜1。立てたときの壁際の盛り上がりは `meniscus`（0〜2、通常は 1、平らにするなら 0）で調節する。
- `heightAt(ml)` と `volumeAt(y)` は表示を変えずに量と高さを換算する。内壁を円錐台の列として計算し、壁際の盛り上がりは見た目にだけ加える。`marks` には目盛りごとの `ml`、`y`、長い線かどうかの `major` が入る。`height` は栓を除く高さ、`radius` は胴の半径。
- 光の映り込みは窓を想定したシェーダーで近似し、背景の屈折は計算しない。台に落ちる影は見本のように舞台で用意する。

器の[寸法と形](../src/things/kit/glassware.ts)、[容量の計算](../src/algorithms/solid/capacity.ts)、[液体の形](../film/glassware/liquid.ts)を分けている。種類、容量、目盛りの有無が同じ器はガラスと栓の形を共有する。最後の1つを片付けると共有した形と目盛りの画像も解放する。

## 試験管と試験管立て

[試験管](../src/things/testtube.ts)と[試験管立て](../src/things/testtuberack.ts)は別々に作れる。空の試験管は `testtube()`、動く液面や目盛りを見せるときは `glassware("testTube")` を使う。両方とも[同じ縦断面](../src/things/kit/test-tube.ts)を使う。丸底のいちばん下が原点。平らな台の上で自立しないので、手で持つか立て台に差す。

```ts
import { testtuberack } from "../../src/things/testtuberack";
import { built, released } from "../../film/counting/kit";
import { glassware } from "../../film/glassware";

const diameter = 0.016, high = 0.15;
const model = testtuberack({ diameter, tubeHeight: high, columns: 6, rows: 1 });
const rack = built(model);
const tube = glassware("testTube", { diameter, high, wall: 0.001, cap: "blue-plastic" });
const [x, y, z] = model.spots!.slot3!.at;
rack.add(tube.root);
scene.add(rack);

// draw で3本目だけ動かす。管の底が上板を抜けてから傾ける。
tube.root.position.set(x, y + liftMetres, z);
tube.set(8, { color: 0x499c92, opacity: 0.8 });

// dispose で試験管を外したあと、台を片付ける。
tube.dispose();
released(rack);
```

- `diameter` は胴の外径10〜25 mm、`high` は全長75〜200 mm、`wall` は側面と底の厚さ0.65〜1.5 mm。指定は m。標準は16、150、1 mm。`rim` は `"rolled"`（巻き縁）か `"plain"`（平口）。映像用は透明と褐色を選べる。
- [試験管の説明と着脱の例](../catalog/things/testtube.md)と[試験管立ての説明と配置例](../catalog/things/testtuberack.md)は作品用の JSON で読める。
- 両方の試験管で `cap` は標準が `"none"`。押し込み式の栓を付けるなら `"blue-plastic"`、`"terra-plastic"`、`"green-plastic"`、`"white-plastic"` から選ぶ。全長 `high` はキャップを含む。標準寸法でキャップを付けると口までの高さは147.2 mm、最後の目盛りは19 mL。開いた状態と閉じた状態の間で管の長さを変えないよう、初めからキャップ付きの管を置き、栓だけを動かす。
- 空の模型では `cap` が着脱する部位。映像用では `stopper` がキャップで、初めに外すには `stoppered: false` を渡す。管の子として取り付けたまま `stopper.visible` を真にし、移動量と傾きをゼロに戻すと `sealed` が真になる。逆さにしても中身が残る。栓を上に抜くには `stopper.position.y` を増やす。量の指定は開閉中も各コマで行う。
- 寸法を一つでも指定するとその大きさを保つ。最後の目盛りを省略すると、内底から口縁の下までの容積の91%を整数 mL に切り下げる。`capacityMl` だけを指定したときはほかの器と同じく相似に拡大縮小する。立て台に合わせるときは外径と長さを指定する。
- 立て台は上の板に貫通穴があり、下の板にくぼんだゴムの受けがある。正面から見て手前の左から右へ、次に奥の列へ `slot1`、`slot2` と数える。標準は横6本、1列。`gap` は隣の外壁までの距離（9〜25 mm）、`clearance` は上板と管の片側の隙間（0.6〜2 mm）。材質 `stuff` は `"beech"`、`"walnut"`、`"alu"`、`"blue-plastic"`。

[16秒の見本](../examples/film/test-tubes/main.json)は次のコマで全景、口、底、引き抜き、傾き、2列の台、空の台を確認できる。

```sh
bun run film contact examples/film/test-tubes/main.json --at 0,3.65,5.5,8.8,10.8,11.5,14.5
```

## 傾ける

`cup.set(100)` で量を指定し、`cup.root.rotation.z = Math.PI / 6` とすると、ビーカーの注ぎ口が30度下がる。器や親を回しても、描画時に[内壁と水平面の交線](../film/glassware/cut.ts)を引き直す。傾けたときの `set` の戻り値は、器の座標系で原点から液面までを面に垂直に測った符号付きの距離。正立用の `heightAt`、`volumeAt` は向きによらず同じ値を返す。

`cup.retainedMl` は今の姿勢で保持できる量を、最後の目盛りを上限にして返す。開いた器では、[注ぎ口に至る内壁の形](../film/glassware/tilt.ts)でこの量が変わる。栓をした瓶は逆さにしても減らない。栓を外すには `stoppered: false` で作るか、`stopper.visible` を `false` にするか、栓を別の親に移す。

単体の `set` は指定量を覚え、描く量だけを `retainedMl` までに抑える。起こした後も注いだ分を減らしておくときは次の `pour` を使う。

## 別の器へ注ぐ

[10秒の見本](../examples/film/pouring/main.json)では225 mLのビーカーを64.8度傾け、約160 mLを空の三角フラスコに移す。

```ts
import { glassware, pour } from "../../film/glassware";

// create で、受け側の位置と両方の器の倍率を決めてから作る。
const cup = glassware("beaker");
const flask = glassware("flask");
const action = pour(cup, flask, {
    sourceMl: 225, targetMl: 0,
    angle: Math.PI * 0.36,
    duration: 4.9, recovery: 1.4,
    gap: 0.046,
    liquid: { color: 0x24a5bc, opacity: 0.74 },
});
scene.add(cup.root, flask.root, action.stream);

// draw で、動作の開始からの秒数を渡す。巻き戻しもできる。
const { sourceMl, targetMl, flightMl, spilledMl } = action.draw(time - 1.6);

// dispose で流れと器をそれぞれ片付ける。
action.dispose();
cup.dispose();
flask.dispose();
```

- [一回の注ぎ動作](../film/glassware/pour.ts)は、立てた受け側と同じ水平な座標系で、注ぐ器の位置と回転を決める。両方の器と流れを同じ親に置く。右から左へ傾け、向きを変えるときは親ごと鉛直軸の周りに回す。動作中の倍率と栓の状態は固定する。
- `angle` は最大傾斜角（0〜πラジアン）。`duration` 秒で傾け、`recovery` 秒で起こす。既定は4秒と1.3秒。`gap` は受け側の口から注ぎ口までの高さ（m）。既定は注ぐ器の高さに1 cm加えた値。口に近づけるときは、傾ける前後に器同士がぶつからない位置を選ぶ。
- `offset: [x, z]` は流れの中心が受け口を通る位置（中心からの距離、m）。既定は中央。落ちる速さと流量に応じて[流れの太さ](../film/glassware/stream.ts)が変わり、液が内底や液面に届くと受け側の量が増える。戻り値は元の器、受け側、空中、こぼれた分の順にすべて mL。口を外れた分、栓で遮られた分、最後の目盛りを超えた分は `spilledMl` に数える。
- ゆっくり傾けて同じ液体を移す場面用。受け口に入るかどうかは流れの中心で判定する。水面に当たった輪は反射で表す。急に振ったときの波、飛び散る滴、こぼれた後の水たまり、異なる液体の混合は計算しない。

```sh
bun run film contact examples/film/pouring/main.json --at 0,3.125,3.25,4.3,5,6.5,6.58,6.75,9.95
```

## 作品での使い方

[『大さじ一杯の、ぼくら』の容器](../works/spoonful/vessel.json)では、実験台に合わせて高さを変えるとき、横と奥行きに縦倍率の平方根の逆数を掛ける。全体の体積が変わらず、目盛りと中身が一致する。液面に触れる流れや霜には、`set` が返した高さに縦倍率を掛けて使う。

[工場の列](../works/spoonful/scene-line.json)は、手前の小瓶を1本置き、同じ液量の遠景を `InstancedMesh` でまとめて描く。1本ずつ液量が変わる[病室](../works/spoonful/ward.json)では個別に作る。
