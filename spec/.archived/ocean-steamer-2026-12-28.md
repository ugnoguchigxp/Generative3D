# 外洋蒸気船と大西洋の敷設船（2026-12-28）

利用者の合意に基づき、沿岸の外輪船 `steamer` を残して[共通船型](../../src/algorithms/boat/ship.ts)に外洋蒸気船を追加した。『大西洋に落とした電線を拾え』の本船を1865年のグレート・イースタン号の姿に置き換えた。

- `ocean-steamer`（貨客用）と `cable-steamer`（敷設用）は同じ船体生成・艤装を使う。細長い鉄製船体、直立に近い船首、低い船橋、帆装、煙突、救命艇、スクリューを共通化する。舞台、甲板、船橋、沈没船、書き出しで同じ設計値を読む。潜水テーマの巡回表は維持する。
- 敷設仕様は全長約211 m、船体幅約25 m、煙突4本、マスト6本。左右外輪を併用する。船内のケーブル槽3基は甲板の開口で示し、船首の引き揚げと船尾の繰り出しが判別できるようにする。図面のない細部、寸法、配色は舞台用の近似とする。
- 作品の本船では専用の煙突差し替えを廃止し、全景と甲板で同一の形を使う。僚船、台詞、尺、プレーヤーは保つ。小物GLBは既存の50 KB以下のものを使う。

## 実装と確認

- [外洋用の艤装](../../src/algorithms/boat/ocean.ts)がマスト、索具、救命艇、通風筒、貨物倉口または敷設設備を配置する。外輪覆いは沿岸用、スクリューは潜水艦用の形状生成を共用。左右の外輪同士、左右のスクリュー同士はそれぞれ同じ頂点を参照する。
- [作品の船](../../works/atlantic/ships.json)は `planned({ kind: "cable-steamer" }, 1865)` で組む。全景の船首滑車から電線の取付点を毎コマ求める。甲板の人物は外輪覆いから離し、船首側の舷が曲がり始める1.2 m手前を原点に据えた。
- `film validate` で準備を検査し、`film contact` で全景と甲板を試写。以前の座標では外輪覆いが人物を遮ったため、移動後に甲板の昼夜28カットを見直した。船の舞台の全景・甲板・船橋・舵輪越し・破断の5視点を両仕様で確認した。
- `test/ships.test.ts`、`test/atlantic.test.ts`、`test/submarine-fleet.test.ts` の88件に合格。寸法の両端、通路と視線、法線、駆動軸、書き出し、両舷から訪れる既存の沈没船と巡回頻度を含む。
- `film frame` で77秒の本船を確認。`film page` で既存の音声を使って457秒のオフライン再生ページを更新した。消音した Chromium で `browser/atlantic.spec.ts` の2件に合格し、音声の長さ、再生、場面移動、再表示時の画の一致を確かめた。
- `bun run verify:all` は対象外ファイルの整形と `browser/stages.fixture.ts`、`scripts/play/japanese.ts` の型検査で止まり、全試験は未実施。上記の関連試験とブラウザー試験は個別に実行した。

| 仕様 | 標準の三角形数（装備GLBを除く） | 持ち出し用の全船GLB（バイト） | 中央破断GLB（バイト） |
| --- | ---: | ---: | ---: |
| 貨客 | 62,020 | 3,563,164 | 3,720,340 |
| 敷設 | 122,104 | 6,653,508 | 6,991,236 |

持ち出し用の全船GLBは確認用に生成した。作品は船体をその場で組み、既存の軸受GLB（10,316バイト）を読み込む。配信用の装備は従来の7点、最大42,100バイト。

## 造形の資料

- [科学博物館の建造時模型と寸法](https://collection.sciencemuseumgroup.org.uk/objects/co41202/builders-whole-rigged-model-of-ss-great-eastern-1853-1857)、[敷設船への改装、43頁](https://www.engagingwithcommunications.com/publications/ITP_Papers/Trans_Atlantic_cable_1866/ITP_Journal_Vol10_Part2_Pages41-45_The_Cable_that_wired_the_world.pdf#page=3)
- [1865年7月23日の全景](https://www.ice-imagelibrary.com/images/transport/the-ss-great-eastern-under-way-23-july-1865/)、[8月2日の船首作業](https://www.metmuseum.org/art/collection/search/383827)
- 貨客用は[初代常陸丸の模型](https://www.vehicle.city.hiroshima.jp/hyperbook_web/model/detail?id=31283)と[船形](https://commons.wikimedia.org/wiki/File:HitachiMaru1898.JPG)を参考にする。
