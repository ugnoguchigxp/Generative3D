# Robot AI アバター

10体の見本を選んで形と動きを試せます。リポジトリの根で次を実行すると、サーバーなしで開ける `verification-reports/stage-robots-2026-12-27/robots.html` ができます。

```sh
bun scripts/robot.ts
```

画面の下にある見本を選んで、右の値を変えます。ドラッグで回転します。手先は平行二指、二本爪、三本爪、四本指の4種類です。「指の開き」は手の形に合わせて、指の間隔か関節の角度を変えます。「設定を保存」で造形の値を JSON に保存し、「設定を開く」で戻せます。動作、再生時刻、指の開き、カメラは確認用です。設定には入りません。

## 立体を作る

```ts
import { robot } from "./scripts/robots";
import { robots } from "./scripts/robots/values";

// 6番目の「検査」の手先だけを替える
const inspector = robot({ ...robots[5]![1], hand: "三本爪" });
const walk = inspector.clips.find((clip) => clip.name === "walk")!;

function frame(second: number) {
    inspector.stand(walk.at(second), 0.65);
    inspector.object.position.z = walk.speed * second;
}
```

- `robot(値)` は省略した所に [値の表](values.ts) の標準値を入れます。完成した値は `values`、three.js の Group は `object` です。乱数と画像は使いません。未知の名前や範囲外の値は RangeError で止めます。
- `height` は直立時の基準身長（m）です。アンテナを含みます。脚の長さ、胴と頭の幅、頭の高さ、腕の長さは身長に対する比です。胴の空間を残すために脚の長さに上限を設け、手が床を越えないように腕の長さも抑えます。高さは姿勢でも変わります。
- `clips` は人の [motions](../people/motion.ts) に機体ごとの関節位置を渡して作ります。待機、歩行、走行、手振り、話す身振り、うなずきの6つです。`stand(姿勢, 指の開き)` は任意の時刻で呼べます。平地を進ませるには、動作の速さ（m/s）で機体の原点を動かします。調整画面ではその場で歩きます。
- 舞台では `stage.actors.add(inspector.object)` で置きます。足元が原点で、+y が上、+z が正面です。各時刻の姿勢と位置を決めてから、`stage.draw(視点, 秒, 時間帯と天気, [inspector.standing()])` として影と顔の位置を渡します。使い終わったら `inspector.dispose()` で外し、形と材料を解放します。
- 制作用の部品です。シアターの台本で `cast` にロボットを指定する入口や、小道具を指でつかむ処理は含みません。伸縮腕はピストンの外観で、モーション中の骨の長さは一定です。
