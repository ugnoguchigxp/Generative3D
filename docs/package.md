# @eumenes/backdrops を使う

[README](../README.md) · [背景ギャラリー](gallery.md) · [テーマごとの説明](themes.md) · [部品の一覧](avatar-parts.md)

[Eumenes](https://github.com/ugnoguchigxp/eumenes) へ渡す背景と部品のパッケージです。会話、感情、音声、人物、メニュー、設定は呼び出す側が管理します。

配るのは、Eumenes の会話の後ろに出る5つのテーマと、それが読む部品・計算・素材だけです（約5 MB、上限の目安は8 MB）。シアター、chat、日用品、部屋、魔法、舞台、作品、制作スクリプト、Web アプリは含みません。範囲は [package.json](../package.json) の `files` に並べてあり、足りない物と余った物は[依存関係の試験](../test/parts-boundary.test.ts)が知らせます。

## ブラウザーに散歩の背景を置く

高さと幅のある `host` 要素を渡します。呼び出す側の描画ループから時刻を秒で渡し、要素の大きさが変わったら `resize()` を呼びます。

```ts
import { createWalk } from "@eumenes/backdrops/themes/walk";

export function mountWalk(host: HTMLElement) {
    const walk = createWalk(host);
    const observer = new ResizeObserver(() => walk.resize());
    observer.observe(host);
    walk.resize();

    let frame = 0;
    function draw(ms: number) {
        walk.render(ms / 1000, false);
        frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);

    return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        walk.dispose();
    };
}
```

`Bun.build` で使う側は、素材と Worker を出力する変換（Eumenes では [`scripts/web-build-files.ts`](https://github.com/ugnoguchigxp/eumenes/blob/main/scripts/web-build-files.ts) の `neighbourFiles`）を加えます。無いと、ビルドは成功しても素材と Worker が出力されません。素材は `new URL("./assets/….glb?no-inline", import.meta.url)` の形で1つずつ書きます。名前を組み立てて書くと見つかりません。

canvas の置き方（親いっぱいに広げ、人物の後ろに置く）は使う側の CSS が決めます。class は `avatar-<テーマ名>` です。three.js は使う側と同じ1つを使います（`peerDependencies`）。

## 外から読める入口

公開する入口は [`exports`](../package.json) にある次のものだけです。Eumenes が読む物に限っています。テーマ名は `space`、`train`、`submarine`、`walk`、`flight` の5つです。`mont` はこのリポジトリでのみ使えます。

| 入口 | 中身 |
| --- | --- |
| `@eumenes/backdrops/themes/<名前>` | 配布する5つのテーマを作る関数、選択肢の表と既定値、人物に渡す値の型 |
| `@eumenes/backdrops/parts/climate/choice` | 時刻・季節・天候の選択肢 |
| `@eumenes/backdrops/parts/pixels` | 描く画素数の決め方 |
| `@eumenes/backdrops/parts/compile-ahead` | 描く前のシェーダーの準備 |
| `@eumenes/backdrops/parts/vision/kinds`・`/patterns`・`/boards`・`/fire`・`/metal`・`/three` | ビジョンの名前、模様の式、画面いっぱいに式を描く道具、描き終えた絵を描き替える段（人物を同じ見え方で描くため） |
| `@eumenes/backdrops/parts/elements/kinds`・`/glsl` | 元素（火・水・土・風・雷・闇・光）の名前と式 |
| `@eumenes/backdrops/parts/corrosion/kinds`・`/three`、`/parts/post` | 錆の種類と描き方、描き終えた後の段（同上） |
| `@eumenes/backdrops/parts/making` | 画面を止めずに、時間のかかる物を別スレッドで作る道具（人物の立方体の模型を作るため） |
| `@eumenes/backdrops/parts/backdrop-gl` | three.js なしの WebGL2 の道具（光のリボンが使う） |
| `@eumenes/backdrops/testing`・`/testing/files` | 試験用。後者は、別スレッドと素材を試験のページへ渡す。Playwright が Node で直接読むので、これだけは素の JavaScript（型は `.d.ts`） |

## 構成

リポジトリ全体の構成です。配るのは、このうち背景に要る物だけです。

| 場所 | 役割 |
| --- | --- |
| [src/algorithms](../src/algorithms/) | [形を作る計算](algorithms.md)。地形、建物、橋、部屋などを数値で表す |
| [src/things](../src/things/)・[src/rooms](../src/rooms/) | [日用品](things.md)、部屋、乗り物の室内の形と材料 |
| [src/parts](../src/parts/)・[src/spells](../src/spells/) | 空、水、地形、建物、生き物などの描画部品と[魔法](spells.md) |
| [src/places](../src/places/)・[src/themes](../src/themes/) | 散歩と車窓が通る[場所](places.md)と、景色に動きを付けるテーマ |
| [src/play](../src/play/)・[src/player](../src/player/) | [台本の検査・場面の計算と再生](play.md#層) |
| [src/stages](../src/stages/)・[src/props](../src/props/) | 台本から使える舞台と小道具 |
| [src/explain](../src/explain/) | [対話型解説](explain.md)の操作検査、比較と復元、模型の計算と描画 |
| [src/testing.ts](../src/testing.ts)・[test](../test/)・[browser](../browser/) | 結合試験用の補助、固定試験、ブラウザーの見本と描画試験 |

画面が直接読む素材は部品やテーマの `assets/` にあります。[依存関係の試験](../test/parts-boundary.test.ts)と[ファイル・関数の長さの試験](../test/size.test.ts)で構成を確認します。

## 背景の検査

```sh
bun run verify test/rooms.test.ts
bun run test:browser browser/parts.spec.ts
bun run test:browser browser/speed.spec.ts
```

作業に関係する試験を選び、ブラウザー試験は1つずつ行います。確認画像は `verification-reports/images/`、速度の計測結果は `verification-reports/speed/table.md` に出ます。人物・メニュー・設定と合わせる試験は Eumenes の `tests/browser/avatar-*.spec.ts` にあります。

全試験が必要なときは[検査の決まり](rules/development.md#変更と検査)に沿って `bun run verify:all` を使います。main への push とプルリクエストでは [GitHub Actions](../.github/workflows/check.yml) が静的検査を行い、固定試験を4分割して実行します。

## Eumenes の画面で見る

2026-12-24に Eumenes の `packages/backdrops/` から分離しました。それ以前の履歴は Eumenes の git にあります。隣に Eumenes があり、開発サーバーが動いているときは、次の手順で手元の変更を確認できます。

```sh
cd ../eumenes
bun run vendor:backdrops
bun run dev:apply -- --web
```

`vendor:backdrops` がパッケージを `vendor/backdrops/` に取り込んで入れ直します。未コミットの変更も含みます。選択肢や公開する入口を変える場合は、[取り込み時の決まり](rules/backdrops.md#eumenes-に取り込むとき)に沿って Eumenes の設定とメニューも確認します。
