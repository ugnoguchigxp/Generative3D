# 車を走らせる、物をぶつける

4輪車は [MuJoCo](https://github.com/google-deepmind/mujoco/blob/main/wasm/README.md) 4.2.0、箱や球の衝突は [Physika](https://github.com/voyager-so/physika) 0.6.0 で制作時に計算する。どちらも1本のアニメーションを持つ GLB を出力する。シアターは指定された秒の姿勢を描く。再生する人の端末では物理エンジンも Python も不要。

## ホームから車両を選ぶ

[3Dシミュレーション](http://localhost:4413/simulations)を開き、車両を選ぶ。「再生」で動き始め、下のスライダーで任意の時刻に移動できる。「追いかける」ではドラッグで回転、ホイールやピンチで拡大。「真上」では経路全体を確認できる。

- [フォークリフト](http://localhost:4413/simulations/forklift)は、Kakudo の通路幅3.5 mの例から、棚の角を90°曲がる6秒間を再生する。破線は前輪軸の中央が通る線。積荷の有無や高さを変えて、荷や後部の動きを見る。通過可能な幅の計算、棚との接触や転倒の判定は含まない。
- [4輪ラジコン](http://localhost:4413/simulations/rc-car)は、左折・直進・右折と摩擦係数2種を組み合わせた6通りの走行を切り替えられる。「車載」にすると旋回台のカメラから見える。画面にある荷物は向きの変化を見るための目印。実機との照合は未実施。

## chat で走行を比べる

[chat の仕組みの実験](explain.md#条件を変える実験)で「4輪ラジコンを左折させて」→「摩擦係数を0.35にして」→「前と比べて」→「再生して」と入力する。「ツール」から「4輪ラジコンの走行」を開き、条件をボタンで変えてもよい。車の初期の前方は画面の右、左折は画面の上。橙の線はカメラの向き。角度は車体が初期の前方に対して、カメラ台が車体に対してどれだけ回ったかを示す。

仮の車で左折すると、3秒後の車体中心は、摩擦係数0.8で前方738 mm・左836 mm、0.35で前方717 mm・左859 mm。この約32 mmは条件を変えたときの終点間の距離。実機に対する誤差は未測定。床材、タイヤ、モーター、制御遅延、レンズ特性は未校正。工場での通行可否や実機の制御には使えない。

## 制作環境

リポジトリのルートで実行する。MuJoCo は開発用依存に含まれる。Physika を使う場合だけ、[単体版](https://github.com/voyager-so/physika/blob/main/docs/standalone.md)を専用の Python 環境に入れる。以下は検査した Mac arm64 の配置。Blender の設定は変更しない。

```sh
bun install --frozen-lockfile
uv venv --python 3.12 downloads/physika
uv pip install --python downloads/physika/bin/python --only-binary :all: -r scripts/physics/requirements.txt
```

| 実行 | 出力 |
| --- | --- |
| `bun run physics car` | 前輪操舵・後輪駆動で左折。車体、4輪、カメラ台、車載カメラの動き |
| `bun run physics car commands.json` | 指令列を変えた走行 |
| `bun run physics trials` | chat 用の左折・直進・右折と摩擦係数2通りの組み合わせ |
| `bun run physics bake` | 初速を与えた球が2段の箱に当たる例 |
| `bun run physics bake scene.json` | 物体の配置や初速を変えた場面 |

実行ごとに `verification-reports/physics-choice-2027-01-02/` の下に別のフォルダーができる。最後に主な出力ファイルの場所が表示される。`car` と `bake` は `motion.glb` と、エンジンの版・入力条件を記した `run.json` を残す。

## 4輪車の指令

[車の設定](../scripts/physics/car.ts)は質量1 kg、軸間160 mm、トレッド140 mm、タイヤ半径35 mm。タイヤは剛体円柱、平らな床、懸架なし。前輪はアッカーマン式の左右別の目標角、後輪は左右同じ目標角速度で動く。旋回台には垂直画角60°のカメラを載せる。カメラの位置と向きが記録される。撮像素子や通信のシミュレーションは含まない。

既定の走行は出力された `commands.json` を編集して再計算できる。例えば、以下は2秒で右へ曲がりながらカメラ台を左に振り、後輪の目標速度をゼロに戻す指令。

```json
{
  "friction": 0.8,
  "commands": [
    { "at": 0, "speed": 0, "steer": 0, "pan": 0 },
    { "at": 0.4, "speed": 12, "steer": 0, "pan": 0 },
    { "at": 1, "speed": 12, "steer": -0.25, "pan": 0.6 },
    { "at": 1.8, "speed": 0, "steer": 0, "pan": 0.6 },
    { "at": 2, "speed": 0, "steer": 0, "pan": 0.6 }
  ]
}
```

- `friction` は床と車輪の滑り摩擦係数。0.05〜2。
- 指令は2〜200点。時刻 `at` は0秒から最大30秒まで、1 ms 単位で増やす。最後の時刻で計算を終える。点間の目標値は線形補間する。
- `speed` は後輪の目標角速度で ±35 rad/s 以内。前進が正。`steer` は前輪中央に仮想の1輪を置いたときの舵角で ±0.55 rad 以内。`pan` は台の旋回角で ±π rad 以内。左が正。
- 計算刻みは1 ms。`poses.json` と GLB は20 ms ごとと最終時刻の姿勢を持つ。時刻 `t` は秒。各行の `poses` は冒頭の `bodies` の順で、位置は m、四元数は xyzw。`angles` は左右前輪と台の実際の関節角（rad）。MuJoCo の前・左・上を GLB の X・−Z・Y に写す。車載カメラ `onboard` は局所 −Z を向く。
- chat は [6通りの記録](../src/explain/models/drive-records.json)を読む。各行は0.1秒ごとの前方・左方向の位置（mm）、車体の向き・左右前輪・台の角度（mrad）。時刻の間だけを線形補間する。模型を更新したら `trials` の出力でこの JSON を更新し、`bun fmt src/explain/models/drive-records.json` を実行する。

## 球と箱の事前計算

[入力例](../scripts/physics/boxes.json)を元にする。`fps` は12〜120、`frames` は初期状態を含む2〜1201コマ。30 fps・91コマで0〜3秒。`bodies` に2〜128個を並べ、少なくとも1個を動かす。

- 一意の `id`、`position`（m）、`shape` を指定する。`box` は3辺の長さ `size`、`sphere` は半径 `radius` が要る。寸法は0.005〜100 m。位置と初速度 `velocity`（m/s）は XYZ 順で **Z が上**。各成分の絶対値の上限は100。
- 省略時は静止、質量 `mass` は1 kg、摩擦係数 `friction` は0.5、反発係数 `bounce` は0。床などは `fixed` を true にする。
- 動く箱に `"pieces": 8` を足すとコンクリートの設定で分割する。指定数は2〜128、破片を含む指定総数は512以下。分割形状の乱数の種は7。
- `scene.vsim` に計算記録、[GLB](https://github.com/voyager-so/physika/blob/main/docs/game-engines.md) に Y 上向きの剛体の動きが入る。ノード名には指定した名前に続いて番号が付く。布や水の変形はこのコマンドの対象外。

## シアターで使う

採用した GLB を作品の JSON の隣に置き、[共通の再生処理](film.md#見本を作品にする)で読む。以下は `works/<作品名>/main.json` の各欄に加える断片。既存のカメラと照明を使う。1単位は1 m。

| 場所 | 加える内容 |
| --- | --- |
| `needs` | `"../../film/physics": ["physicsClip"]` |
| `create` の `$async` 内 | `{"let":{"take":{"$await":{"$":["physicsClip",{"$asset":"./motion.glb"}]}}}}` |
| 同じく準備時 | `["scene.add", "=take.object"]` |
| `draw` の描画前 | `["take.set", "=time"]` |
| `dispose` | `["take.dispose"]` |

`take.duration` は秒。途中から動かす場合は `time` から開始秒を引く。範囲外は先頭か終端の姿勢で止まる。検証は `bun run verify test/physics.test.ts`。Physika 環境がない場合は Python を使う検査だけを省略する。
