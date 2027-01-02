# インドの舞台を歩く

散策ページでは、1920年代のカルカッタの街区、現在のグワーリヤルの石窟寺院をモデルにした参道、現代のケーララの中庭を行き来できます。カルカッタでは手動で歩くほか、自動で街区を一周できます。カルカッタの実験室には専用のページがあります。[舞台の設計と考証](../spec/.archived/india-stages-2026-12-29.md)に、資料で確かめた範囲と撮影のために決めた寸法を記録しています。

## 開く

```sh
bun scripts/india.ts
```

`verification-reports/india-stages-2026-12-29/` に次の2ファイルができます。どちらもChromiumのWebGL 2で単独で開けます。サーバーも通信も要りません。

- `index.html` で散策できます。カルカッタ10視点、グワーリヤル5視点、ケーララ4視点の計19視点で、石刻の写真と図版を収めています。
- `laboratory.html` で実験室を開けます。「実験台」と「試料と接眼部」の2視点があり、室内を自由に歩けます。

| 操作 | できること |
| --- | --- |
| 上の地名（散策のみ）、左の視点名 | 場所を移る、同じ構図に戻す |
| WASD、矢印キー、画面下の矢印 | 向いている方向を基準に前後左右に歩く |
| ドラッグ、ホイール | 見回す、画角を変える |
| 自動散歩 | カルカッタの表通りから一周する。もう一度押すとその場で止まる。移動キーでも自由歩行に戻る |
| 朝・昼・夕 | 同じ場所で光を変える |
| H または右上のボタン | 操作欄を隠す、戻す。Escでも戻せる |
| 1892年の図版を重ねる | グワーリヤルで石刻の写真と図版を比較する。数字の視点は図版から始まる |

散策の出発地は `index.html` の後ろに `#calcutta`、`#gwalior`、`#kerala` を付けて指定できます。以前のリンク `index.html#laboratory` を開くと、同じフォルダの `laboratory.html` に移ります。俯瞰や輪の真上など、立てない位置から歩き出すとその舞台の最初の視点へ戻ります。

## 散策の見どころ

- **カルカッタ。** ボウバザール通りの旧研究所前から、線路沿いの店、横丁、裏通りへ。約129 mの周回路で、旧館へは正門から階段を上がります。「ボウバザール通り」では石の間に埋めた軌道と反射を、「店先」では本屋の棚と台を見られます。「茶店」「反物」「香辛料」で品物に寄れます。朝は旧館の正面、昼は線路の先、夕は反対側から日が差します。商店の名前や並び、道路の幅、雨上がりの光景は演出上の設定です。歩ける範囲はこの街区に限ります。
- **グワーリヤル。** 岩壁の道から柱の間を抜け、左の壁に向きます。数字の視点では4行目の庭の長さ270と20行目の花輪の数50を見比べられます。写真と図版では写し取った角度や欠け方が違います。数字が読みやすいのは白黒の図版です。
- **ケーララ。** 縁から真上、ひもの両端へ。直径1 mの輪に長さ約3.042 mのひもを載せました。継ぎ目に約10 cmの隙間が残ります。実演用の現代の中庭です。

## カルカッタの実験室

幅6 m、奥行き5 mの部屋で、試料に光を当てる方向と接眼部の向きを見比べられます。旧館の扉から実験室までの間取りは史料で確定できないため、独立した舞台にしています。器具は配置模型です。

## ほかの町でも使える部品

- [街路樹](../src/parts/trees/street.ts)の `streetTrees` に位置、向き、木の高さを渡します。`shade` は共通の樹木生成で日陰を作る広葉樹、`coconut` は群島のココヤシです。広葉樹は樹冠まで、ヤシは幹の先までの高さを指定します。
- [街路](../src/parts/paths/street.ts)の `streetPath` は中心線と道幅、舗装、濡れ具合から路面を作ります。`tram` で歩道幅、軌間、複線の中心間隔を指定すると、側溝のある通りにレールが入ります。四つのレールと溝は路面のシェーダーで描きます。通りは石、横丁は敷きれんが、裏通りは踏み固めた土です。
- [店と家の小物](../src/stages/india/goods.ts)は籠、植木鉢、木箱、腰掛け、樽、畳んだ布の作り手を使います。場所は位置と向き、色を決め、舞台が同種の物をまとめて描きます。

## 映像の作品で撮る

[舞台の入口](../src/stages/india/index.ts)から四つの舞台の視点、二人分の立ち位置、歩く区間を取得できます。実験室は従来どおり `createIndiaStage("laboratory")` で呼び出せます。座標はメートル、上はYです。[場所](../src/places/india/index.ts)が照明と空を用意します。散策と同じ[接地影と水たまりの反射](../src/parts/daylight/three.ts)を含めるときは、透視カメラで `stage.draw` を使います。見本と同じようにレンダラーの影を有効にします。影の自動更新を止める場合は場所や時刻を変えたときに更新します。

```ts
import { createIndiaStage, walkingView } from "../../src/stages/india";

const stage = await createIndiaStage("calcutta");
stage.light("morning");
const view = walkingView(12);
camera.rotation.order = "YXZ";
camera.position.set(...view.eye);
camera.lookAt(...view.to);
camera.fov = view.fov;
camera.updateProjectionMatrix();
stage.draw(renderer, camera);
// 場所を使い終えたら解放する
stage.dispose();
```

`stage.views` で固定視点を、`stage.marks` と `stage.walk` で足元の座標を取得します。カルカッタの `walkingView(距離)` は周回路の進行方向を返します。見本で旧館を振り向く動きは見本側で加えています。手動で歩く場合は[足場と移動](../src/algorithms/india/index.ts)の `indiaFloor(場所, x, z)` と `advance(場所, [x, z], dx, dz)` を使えます。グワーリヤルでは図版を見せるカットごとに `stage.showPrint?.("print" in view)` を指定します。石の写真だけを撮るときは `false` を渡します。

## 石刻の資料

- [Ms Sarah Welch 撮影、Chaturbhuj Temple, Gwalior Fort, Madhya Pradesh 34](https://commons.wikimedia.org/wiki/File:0121521_Chaturbhuj_Temple,_Gwalior_Fort,_Madhya_Pradesh_34.jpg)（[CC0](https://creativecommons.org/publicdomain/zero/1.0/)）。全体をWebPに変換し、壁面の四隅に対応する部分を表示します。
- E. Hultzsch, “The Two Inscriptions of the Vaillabhattasvamin Temple at Gwalior”, [Epigraphia Indica 第1巻、1892年、154〜161頁と160頁の後の図版](https://upload.wikimedia.org/wikipedia/commons/2/26/Epigraphia_India_Vol_1.pdf#page=189)。[同じ版のスキャン](https://archive.org/details/EpigraphiaIndicaVol1)のPDF 189枚目から銘文部分を抜き、WebPに変換しました。原版の数字を保ち、現代の字を描き加えていません。
