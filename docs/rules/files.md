# 作った物の置き場所

原本と下の表の完成素材は git に載せる。**完成した GLB は作り直せても残す。** 試作、確認用の出力、キャッシュ、再生成できる配信用 HTML・動画は git に載せない。

## 完成素材

| 残す物 | 置き場所 |
| --- | --- |
| 台本、コード、完成した説明文 | それぞれの作り元。説明文は `catalog/` |
| 部品として完成した GLB | [生成スクリプトで検査](models.md#blender-と-glb)して `models/<作り元>/` に置く |
| 画面から直接読む GLB・WebP | `src/parts/<部品>/assets/`、`src/props/modelled/assets/` など |
| 最終の Blender ファイル | `scripts/<作り元>/` 直下に1モデル1つの `.blend` |
| 人物用の縮小した人体データとライセンスの写し | `src/people/assets/people.bin` とその隣 |
| エピソードの声・効果音・BGM | 作品は `works/<作品名>/` 内、台本 JSON は `scripts/play/tales/<作品名>/` 内。各作品の台帳が読む場所に置く |
| 見本の音 | `scripts/sound/samples/` など、見本が読む場所 |
| README の紹介用の絵 | `docs/images/` に 512×512、WebP 品質60、1枚 100 KB 以下 |

[保存先の検査](../../test/kept-files.test.ts)で種類と場所を確かめる。検査を変えるのは、git に載せる物の種類を利用者と決めたときだけ。

## 作業中の物

- 一括で書き出した動画と字幕は `movie/` に置き、git に載せない。
- 確認用の絵・動画・音・ログ、計測結果、設計用の絵はリポジトリの根や `scripts/`・`src/`・`docs/`・`spec/`・`test/` に出さない。`verification-reports/<作業名か道具名>/` にまとめる。道具に決まった出力先がある場合はそこを使い、設計書のある作業の専用フォルダは設計書と同名にする。
- 共通プレーヤーは `verification-reports/theater/play.html` の一つだけ。作品データは同じフォルダの `film/` と `sound/`、共通素材は `assets/` に置く。作品別の再生 HTML は出力しない。映像の試写、合成後の音、MP4 は `verification-reports/film/` や `verification-reports/sound/` の作品ごとの出力先に置く。シアターの MP4 は利用者が「動画出力」を押したときだけ作る。
- GLB の写真、値の両端の一覧、下書き、落第品、圧縮前の GLB、途中の `.blend`・`.blend1`、焼き込みの絵は `verification-reports/models/` などに置く。確認の絵は WebP にし、比較は1枚に並べ、元の PNG は残さない。同じ絵の撮り直しは上書きする。
- 外から取り寄せた大きな元データやモデルは `downloads/<名前>/` に置き、git に載せない。

## 掃除

- `verification-reports/` には後で必要になる原本を置かない。結果は `spec/` に文章と数字で残す。合意待ちの試作などを一時保管するときは、フォルダに `KEEP.md` を置き、1行目に理由と消してよい時期を書く。
- `bun scripts/clean.ts` で対象を確認する。[掃除スクリプト](../../scripts/clean.ts)は共通プレーヤー、作品データ、共通素材、移行前の音付き HTML、`KEEP.md` のあるフォルダを残す。`downloads/` は `--downloads` を付けたときだけ対象になる。**実際に消す `--yes` は頼まれたときだけ**。ほかの作業の物を手で消さない。
