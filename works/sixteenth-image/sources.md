# 『十六枚目に、点がひとつ』の資料

本編の語りは [script.json](script.json)、初稿と演出の意図は [screenplay.md](screenplay.md) にある。人物の声は一人の語り手が読み、本人は静止した記録写真で登場する。発言は後年の回想や取材の短い訳。交信の録音は使っていない。

## 人物と飛行の写真

| 本編 | 写真と出典 |
| --- | --- |
| ダン・コー | [Space Telescope Science Institute の人物紹介](https://www.stsci.edu/stsci-research/research-directory/dan-coe) |
| タイガー・シャオ | [JWST SAPPHIRES のチーム紹介](https://jwst-sapphires.github.io/team.html)の肖像。コーらとともに画像を調べ、2024年の論文で筆頭著者を務めた。 |
| ナンシー・グレース・ローマン | [NASA の写真集](https://science.nasa.gov/gallery/nancy-grace-roman/)。卓上にあるのは観測衛星の模型。[ハッブル計画への貢献と、編み物の逸話](https://science.nasa.gov/missions/hubble/four-successful-women-behind-the-hubble-space-telescopes-achievements/) |
| ディスカバリーの船内、貨物室、飛行士 | [NASA の STS-31 記録](https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/deployment/)。スティーブン・ホーリー、ブルース・マッカンドレス、キャシー・サリバンの肖像。翼の動きと船外活動の待機は [NASA の飛行記録](https://svs.gsfc.nasa.gov/13081) でも確認できる。 |
| 主鏡の作業と補正装置の取り付け | [NASA の第1回整備飛行の記録](https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-1/) |
| リー・ファインバーグ | [NASA の人物紹介と肖像](https://science.nasa.gov/people/webb-people-lee-feinberg/)、[NASA のインタビューと写真](https://www.nasa.gov/people-of-nasa/james-webb-manager-lee-feinberg-is-committed-to-space-telescopes-and-music/)。ウェッブと撮った肖像はハッブル整備当時より後のもの。[電話での依頼と材料選びの口述記録](https://www.nasa.gov/wp-content/uploads/2025/07/feinbergld-7-3-18.pdf#page=1)、[金色の主鏡](https://science.nasa.gov/mission/webb/webbs-mirrors/)、[試験画像を説明する写真](https://www.nasa.gov/image-article/nasa-leadership-previews-first-images-from-james-webb-space-telescope/)（NASA / Bill Ingalls） |
| キース・パリッシュ | [NASA の人物紹介](https://science.nasa.gov/people/webb-people-keith-parrish/)。[確認の得られなかったスイッチと運用側の判断](https://science.nasa.gov/blogs/webb/2021/12/31/first-of-two-sunshield-mid-booms-deploys/)、[本人の振り返り](https://science.nasa.gov/blogs/webb/2021/12/31/with-webbs-mid-booms-extended-sunshield-takes-shape/) |

## 観測画像と説明図

- 第1・16場は、同じ場所を波長の違う窓で探すための説明図。番号は波長順で、実際の観測順とは異なる。第6場の三枚は [Coe ら（2013）図2の JD1](https://arxiv.org/pdf/1211.3663#page=7) の F125W・F140W・F160W。ここでは光の強い場所が黒い。第14場の帯の位置には同論文の表1を使い、幅は模式的に示した。
- 第5・6場は [同じ星の COSTAR 補正前後](https://science.nasa.gov/missions/hubble/comparative-view-of-a-star-before-and-after-the-installation-of-the-corrective-optics-space-telescope-axial-replacement-costar/) と [三世代のカメラで写した M100](https://science.nasa.gov/asset/hubble/m100-wfpc1-wfpc2-wfc3/)。光の道すじは焦点の違いを強調した図で、補正装置内部の光学設計は省略した。
- 第2・6・7・13場の比較は [NASA 公開の同一視野の画像](https://science.nasa.gov/blogs/webb/2022/10/26/webb-offers-never-before-seen-details-of-early-universe/)。観測は NASA、ESA、CSA、STScI、Tiger Hsiao（Johns Hopkins University）、画像処理は Alyssa Pagan（STScI）。三か所の像は同一天体。各像の中の明るい二つの塊と区別する。
- 第12場は NASA の [試験画像のモザイク](https://science.nasa.gov/blogs/webb/2022/02/11/photons-received-webb-sees-its-first-star-18-times/) と [整列と重ね合わせの実画像](https://science.nasa.gov/blogs/webb/2022/02/25/webb-mirror-alignment-continues-successfully/)。一枚だけ動かして像を往復させる部分と六枚ずつ重ねる途中は説明図。点の番号は画面で数えるために付けた。
- 第14・15場は [Hsiao ら（2024）](https://iopscience.iop.org/article/10.3847/1538-4357/ad6562/meta) に基づく。赤方偏移 10.165 に対して波長は 11.165 倍。スペクトルの高さやガスの分布は説明図。酸素の量は水素に対する原子核の個数比で、10万 × 10^(7.79 − 12) ≈ 6.17。星の一生は酸素が星の外に出る過程の一例。

## 機体と音

- シャトル、ハッブル、ウェッブ、地球と太陽にはリポジトリの共用モデルを使用。ハッブルを支えるアームはシャトルの肩、肘、手首を使い、放出を見せる角度に合わせた。1990年の巻き取り式の翼は[太陽電池のセルと配線](../../src/algorithms/rocket/solar.ts)に巻き取り軸を組み合わせた。アリアン5は共用のエンジンノズルを使い、機体と覆いは作品用に組んだ。第8場の透視図と第9場の分離には同じ覆いを使った。飛行中の時間を短縮し、左と右は模型を正面から見た向きで示している。機体の格納は展開手順の逆再生で仕組みを示す。[ESA の打ち上げ記録](https://www.esa.int/ESA_Multimedia/Videos/2021/12/Liftoff_replay_Webb_on_Ariane_5)、[分離の記録](https://www.esa.int/ESA_Multimedia/Videos/2021/12/Webb_separation_from_Ariane_5) を参照。
- 第2場の陽炎は、共用の街区、道路、街灯、樹木と空で作った夏の通りを使い、路面付近の像を時間とともに揺らした。第5場の編み物は、[居間の小物](../../src/places/house/rooms/living.ts)を使って逸話を表現した。ローマンの私物や自宅を再現したものではない。
- 第3場は [NASA の STS-31 の記録](https://www.nasa.gov/mission/sts-31/) と[整備棟の写真](https://www.nasa.gov/image-detail/amf-ksc-90pc-0666/)、第9場は [ESA の ELA-3 俯瞰写真](https://www.esa.int/ESA_Multimedia/Images/1998/01/ELA-3_launch_complex)と[ウェッブを載せたアリアン5の搬入写真](https://www.esa.int/ESA_Multimedia/Images/2021/12/Webb_on_Ariane_5_roll-out_to_the_launch_pad26)を参照した。発射台、整備塔、給水塔は共用の鋼材と配管で組み、周囲には共用の工場設備、樹木、屋外舞台の空を使用した。画面で機体と設備の関係が読めるよう、施設間の距離や配置を縮めている。雲や光は演出による。
- 第4・9場の工具箱は共用の [chest](../../src/things/chest.ts) に取っ手、留め金、格納用のレールを付けた模型。実際に積んだ工具箱の形状は確認できていない。
- 第7・8・14場の光路図には各時代の望遠鏡を使い、第8場で冷却する二種類の試作鏡はウェッブの分割鏡の形にそろえ、材質を色で区別した。熱源の例には[手の共用モデル](../../film/workbench/hand.ts)を置いた。第15場の星の表面は共用の太陽の画像を流用した。酸素を放出する大質量星の説明用で、太陽の将来を示す場面ではない。
- 第10場のカバーはウェッブの台座と5層の膜に断熱材と巻き取り軸を組み合わせた側面図。厚さと間隔を広げ、折り方や留め具は簡略化した。第12場は同じウェッブから取り出した主鏡18枚のうち、一枚の傾きと一つの星像の移動を同期させた。角度、移動量、鏡と点の対応は説明用。
- 温度と機体のわずかな動きは、チームが突き合わせた情報の種類を示す図。実測グラフや管制画面の複製は使っていない。編み針の音も演出による。
- 語りは作品の収録キューで作成。劇伴は [はやぶさのオリジナル曲](../../scripts/film/hayabusa/music.ts) を使用。発射、紙、金属などの効果音には同作と paper-voice、guest-star の既存素材を使った。音を置いた位置は [sound.json](sound.json) と [score.json](score.json) にある。
