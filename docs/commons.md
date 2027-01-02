# 牛・豚・ヘビ、楽器、滑車・クランク、風車・水車

どの作品でも使える、共通の模型14点です。どれも 40,000 バイト以下、実寸（メートル）です。Blender のスクリプトで作ります。

| 名前 | 何か | 動き（クリップ） | 名前で回せる・外せる部品 |
| --- | --- | --- | --- |
| `cow` | 乳牛。白と黒のまだら。肩の高さ約1.4 m | `walk`（1.4秒）　`idle`（5秒）　`graze`：草を食べる（4秒） | 骨 `head`・`neck1`・`neck2`・`earl`・`earr`・`tail1`〜`tail3` |
| `pig` | 豚。高さ約0.7 m | `walk`（0.9秒）　`idle`（4秒）　`root`：鼻で地面を掘る（3秒） | 骨 `head`・`neck`・`earl`・`earr`・`curl`（しっぽ） |
| `snake` | ヘビ。長さ1.5 m | `slither`：這う（1.6秒）　`idle`：鎌首を上げて見回す（4秒） | 骨 `b1`（しっぽ）〜`b15`（頭）・`tongue` |
| `piano` | グランドピアノ。88鍵 | なし | `lid`（ふた。軸は左の長い辺）・`prop`（つっかい棒）・`stool` |
| `violin` | バイオリン。立てて正面を向く | なし | `bow` |
| `guitar` | アコースティックギター。立てて正面を向く | なし | なし |
| `flute` | フルート。口元が +x | なし | なし |
| `trumpet` | トランペット。吹き口が +x、ベルが −x | なし | なし |
| `drum` | ひもで締める小太鼓 | なし | `sticks` |
| `taiko` | 台に載せた長胴の太鼓。打つ面が正面 | なし | `stand`・`sticks` |
| `pulley` | つるした定滑車。おもりとロープ | `haul`：おもりが0.14 m 上がって戻る（5秒） | `sheave`（輪）・`load`・`pull` |
| `crank` | クランクとピストンの模型。筒の手前が切ってある | `turn`（3秒） | `wheel`・`rod`・`piston` |
| `windmill` | オランダ風の風車。高さ約23 m | `turn`（8秒） | `sails` |
| `waterwheel` | 上から水を掛ける水車と小屋 | `turn`（9秒） | `wheel`・`water`・`hut` |

ファイルは `models/commons/<名前>.glb`、Blender で開ける原本は `scripts/commons/<名前>.blend` です。

## 使い方

圧縮してあるので、読む側に meshopt が要ります。Blender では GLB を開けません。原本の `.blend` を開きます。

```ts
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene, animations } = await loader.loadAsync(
	new URL("../../models/commons/cow.glb", import.meta.url).href,
);
const mixer = new AnimationMixer(scene);
mixer.clipAction(AnimationClip.findByName(animations, "walk")).play();
// コマごとに、時刻から直接
mixer.setTime(seconds);
scene.position.z = seconds * 0.576;
```

正面は +z、上は +y、動物の左は +x、足元は y = 0 です（滑車だけは、いちばん下がったロープの端が 0）。動きはどれも、終わりが始まりにつながります。

歩く動きは、その場の足踏みです。足が滑らないように進める速さは、牛が毎秒 0.576 m、豚が 0.426 m、ヘビが 0.325 m です。速さを変えるときは、クリップの `timeScale` も同じ割合で変えます。

同じ動物を何頭も出すときは、`three/examples/jsm/utils/SkeletonUtils.js` の `clone` で写します。

## 作り直す

```sh
bun scripts/commons/make.ts cow windmill       # 名前を省くと全部
bun scripts/look.ts models/commons/cow.glb     # 形を見る
bun scripts/commons/clips.ts models/commons/cow.glb   # 動きを、1つにつき8コマで見る
```

形は、`beasts.py`（動物）、`music.py`（楽器）、`machines.py`（滑車とクランク）、`mills.py`（風車と水車）にあります。動物は、胴・首・頭・脚を線に沿った断面で作り、1枚の皮にまとめてから頂点を減らします。歩く脚は、足を置く場所を先に決め、そこへ届くように曲げます。

40,000 バイトを超えた物と、GLB の検査に落ちた物は `models/commons/` に入れず、`verification-reports/models/commons/faulty/` に出します。
