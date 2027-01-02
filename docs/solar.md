# 太陽系模型室

[太陽、8惑星、月、木星の4衛星の GLB](../models/solar/) と同じ定義から、角度や照明を変えられる模型を作ります。地球の海岸と湖は現代の地図が原本です。地表の色、氷、雲、夜の灯り、ほかの天体の模様は撮影用に生成します。

## 開いて試す

```sh
bun scripts/solar.ts --view
```

`verification-reports/solar-system-2026-12-29/solar.html` を Chromium で開きます。GLB、海岸、観測表、描画コードを含み、通信は発生しません。`solar.html#saturn` のように GLB の名前で最初の天体を選べます。

- **天体**で「日本」を押して「左右で比較」を選び、「大気」から「地形を確認」を押すと、同じ角度で右だけ雲・反射・海氷・灯りが消えます。「雲と大気」で戻します。ドラッグで回転、右ドラッグで移動、ホイールで拡大、クリックで地表に印を固定します。裏側では印が消えます。経緯度、昼夜と雲の割合は右上に出ます。
- **光と影**の「順光」「半分」「逆光」で位相を変えます。太陽直下点、境界の幅、直射光と夜側の補助光は別々に指定できます。土星では太陽直下の緯度を −17° にして「環と本体の影」を動かすと、環が本体に落とす影と本体が環に落とす影を確認できます。
- **大気**の「大気の濃さ」「光の層の厚さ」は地表への光の通り方と外縁の輝きに効きます。[宇宙旅行の描画](../src/themes/space/world-shader.ts)を参考に、斜めの光路での減衰、縁をかすめる光、高度による密度変化、逆光で強まる散乱を使っています。雲には量、濃さ、速さ、地上の影、高さ、模様の種があります。雲の高さは影のずれに効きます。
- **影と食**で日食、月食、イオが木星の影を通る様子、木星面を横切るイオの影を選びます。赤道上の中央通過を0分とする円軌道の説明図です。図の線・塗り、衛星の表示倍率、地表に落ちる影の濃さは幾何上の接触時刻や受光率に影響しません。受光率は太陽の方向から見た面の直射光を積分した概算です。気差や地球大気による月食の赤い色は含みません。
- **観測記録**は下表の受光時刻を動かします。正面・北・太陽の方向は固定されます。「光の位置」で対象から観測者までの光行時間をたどれます。イオの「部分食」「皆既食」「木星の裏」は、直射が減る場合と視線が遮られる場合を見比べる例です。観測者は天体の中心です。画面上の直径と補助光は鑑賞用に調節できます。
- **公転**では太陽と8惑星、地球と月、木星と4衛星を上や横から見られます。軌道間隔と大きさを両方とも左端にすると実寸比です。初期位相は説明用で、同一平面の円軌道を使います。天体をクリックすると「天体」に移ります。

「設定を編集」で JSON の保存・読込ができます。天体や画面を切り替えると設定は初期化されるため、残したい値は先に保存します。「完成 GLB を保存」は赤道半径 1 m の標準形と地表色、土星の環を保存します。地球の GLB は地表の WebP を内蔵しており、単体で開くには `EXT_texture_webp` 対応のビューアが必要です。ほかの13天体は頂点色を使います。どの GLB も外部の画像は不要です。視点、雲、大気、光、影は設定と一緒に共通の描画関数で再現します。地球に寄る場合は「計算モデル」を使うと海岸を細かく描けます。

全14天体で、経度方向に16分割して同じ形のデータを共有しています。GLB を直接扱う場合、`surface` と土星の `rings` は回転した子メッシュを持つグループです。子の回転を含めて読み込みます。圧縮前後の比較は[地球](../spec/.archived/solar-system-2026-12-29.md#地球の軽量化)と[ほかの13天体](../spec/.archived/solar-system-2026-12-29.md#地球以外の13天体の軽量化)にまとめています。

## 作品で使う

準備時に[天体ごとの関数](../film/solar/model.ts)を一度呼び、返った `object` をシーンに置きます。完成した再生ページに入るのは、その作品で使う天体の GLB だけです。

| 対象 | 読み込む関数 |
| --- | --- |
| 太陽・地球・月 | `loadSun`、[loadEarth](../film/solar/earth.ts)、`loadMoon` |
| 水星・金星・火星 | `loadMercury`、`loadVenus`、`loadMars` |
| 木星・土星・天王星・海王星 | `loadJupiter`、`loadSaturn`、`loadUranus`、`loadNeptune` |
| 木星の4衛星 | `loadIo`、`loadEuropa`、`loadGanymede`、`loadCallisto` |

`sun` には天体の中心から見た太陽の向きをワールド座標で渡します。天体やカメラを回してもその向きから光が当たります。夜側の明るさは `state.fill`、明暗の境界の幅は `state.soft`、土星の環の影は `state.ringShade` で調整します。ほかの天体による食の計算と影の濃さの調整には、模型室の「影と食」を使います。

[望遠鏡](../works/late-moon/scope.json)や図解に同じ像を何度も描くときは、シーンに置く前に `discOf(renderer, model, 720)` で正面から撮ります。[discOf](../film/solar/disc.ts) は球面だけを透過背景の Canvas に残します。土星の環や外側の大気を見せるときは3Dのまま描きます。共通の空では、太陽と月の表面色を同じ計算で小さく投影し、月の満ち欠けや地平線のかすみを空の側で加えます。

地球儀では `air` と `clouds` を0にし、必要なら `grid` で経緯線を出します。

```ts
import { loadEarth } from "../../film/solar/earth";

const earth = await loadEarth({ clouds: 0.25, fill: 0.15 });
scene.add(earth.object);
earth.object.scale.setScalar(0.125); // 赤道半径
earth.sun.set(-1, 0.5, 0.8); // 地球の中心から太陽への向き（ワールド座標）

// 各コマ。正面から +Z 側のカメラで日本を見る場合
earth.object.rotation.set(35.69 * Math.PI / 180, -139.69 * Math.PI / 180, 0, "ZXY");
earth.state.time = time;
renderer.render(scene, camera);

// 作品を閉じるとき
earth.dispose();
```

単独の天体を撮るときや高精細な海岸線、食、観測記録を使うときは、模型室と同じ計算モデルとカメラを次のように使います。

```ts
import { loadSolar, shot, stage } from "../../film/solar";

const maps = await loadSolar();
const globe = stage(maps);
const paris = {
  ...shot("earth"), lon: 2.35, lat: 48.86, north: 0,
  diameter: 640 / 1080, sunLon: -45, sunLat: 0, clouds: .18,
  air: .6, fill: .04, cloudShadow: .25, track: true,
};
// renderer の描画先と viewport は作品が用意します。
globe.draw(renderer, { ...paris, time: seconds }, 1920, 1080);
const pin = globe.at(2.35, 48.86); // x, y は左上からの比率。visible, day, cloud も返す
// 使い終えたら globe.dispose() と maps.dispose() を呼びます。
```

「JSON 保存」で得たファイルを作品の隣に置き、`"needs": { "./earth.json": ["default as settings"] }` で読むと、`settings.shot` を `paris` の位置に置けます。`data: "glb"` を選んだ場合は `GLTFLoader` で読んだ完成品の `scene` を `draw` の第5引数に渡します。GLB のジオメトリと地表テクスチャは読んだ側が所有します。公転の描画は [systemView](../film/solar/system.ts)、食と光の説明図は [shadowChart と lightPath](../film/solar/guides.ts) を使います。

| 値 | 意味 |
| --- | --- |
| `lon, lat, north` | 度。東経、地理緯度、画面の上から時計回りの北。極では経度で子午線を指定 |
| `diameter, offsetX, offsetY, fov` | 直径は画面短辺に対する比。移動量は幅・高さに対する比で右下が正。縦画角は度、0は平行投影 |
| `spin, time, track` | 度毎秒、上映秒、同じ地点を追うか。公転画面だけ `time` は地球日。食は `minutes`、観測表は `minuteUT` |
| `cloudHeight, height` | 天体の赤道半径を1とする雲の高さと大気の密度が 1/e になる高さ |
| `seed, detail, data` | 種は整数。分割は0・1・2で周方向64・128・256。自動は投影直径に応じて選ぶ。地球の海岸線は種で変わらない |
| `version` | 1。定義・海岸・観測表と設定の組み合わせ。値と範囲は [shot と limits](../film/solar/index.ts) |

`longitude(140, -100, fraction)` は太平洋経由で経度を補間します。第4引数で周回数を足せます。`fromSpace` は同じ座標系でのカメラ、天体中心、太陽の位置（km）、上方向、姿勢、縦画角と縦横比から正面を計算します。模型の局所軸は北が +Y、経度0° が +Z、東経90° が +X です。`body({name: "saturn", radius: 1, detail: 1}, 7)` は数値だけで回転楕円体と環を作ります。地球の完成 GLB は、[海と陸を別々に着色](../scripts/film/solar/map.ts)し、海陸マスクで合成した3072×1536画素の地表を使います。計算モデルでは8192×4096画素の海陸マスクを直接使います。

## データの範囲

| 観測者 → 対象 | 受光時刻 UT | 補間間隔 | 姿勢と位置 |
| --- | --- | --- | --- |
| 月中心 → 地球 | 2026-01-01 00:00〜翌日00:00 | 30分 | ITRF93、DE441 |
| 地球中心 → イオ | 2026-01-01 15:30〜18:30 | 2分、現象の区分は1分 | IAU_IO、jup365_merged |

[JPL Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html) の観測者表から直下点、北極の位置角、視直径、光行時間、位相角と可視状態を読みます。イオは西経を東経に、天球の北極位置角は画面の時計回りに換算します。部分食は光がイオを出た時刻に合わせた太陽・木星・地球のイオ中心の位置（ICRF、LT+S）を使います。食の縁は球近似です。表の範囲外はエラーです。1676年の現象をこの表で扱うことはできません。[取得条件](../scripts/film/solar/horizons.ts)と[比較結果](../spec/.archived/solar-system-2026-12-29.md)を参照してください。

天体の大きさと周期は JPL の[惑星](https://ssd.jpl.nasa.gov/planets/phys_par.html)・[衛星](https://ssd.jpl.nasa.gov/sats/phys_par/)・[平均軌道要素](https://ssd.jpl.nasa.gov/sats/elem/)を参考に丸めた値です。地球の海陸は Natural Earth 1千万分の1の[陸](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/)と[湖](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/)を使います。[利用条件](https://www.naturalearthdata.com/about/terms-of-use/)はパブリックドメインです。海岸線の年代差、当日の気象、現地の建物は含みません。

## 作り直す

`bun scripts/solar.ts` は全14点、`bun scripts/solar.ts earth saturn` は指定した GLB を検査し、合格品だけを更新します。模型室も更新するときは最後に `--view` を実行します。

海陸マスクの再生成に限り、[Natural Earth の GeoJSON](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) の `ne_10m_land.geojson` と `ne_10m_lakes.geojson` を `downloads/natural-earth/` に置き、`bun scripts/solar.ts --atlas` を実行します。[変換器](../scripts/film/solar/atlas.ts)で両ファイルの SHA-256 を照合します。観測表の再生成は `bun scripts/solar.ts --horizons` で [Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html) の結果を `downloads/solar/` にキャッシュします。通常の描画、検査、GLB の生成にはどちらの原本も要りません。
