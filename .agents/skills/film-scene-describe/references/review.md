# シーン説明の分担と検収

## 分担する

`/assets/scenes.json` の同じスナップショットを使い、1項目1行で渡す。公開先は最初に決める。既存の登録MDはその名前を使う。新規の台本は `tale-<作品ID>-<代表場面ID>.md`、映像は `film-<作品ID>-chapter-<章番号>.md` を目安にし、既存名との重複を調べる。代表に決めた出典を後から別の出典で上書きしない。台本の `setup-…` は配置の変更で変わり得るため、項目IDに添えて原本と全出典IDを残す。

| 図鑑項目ID | 正式MD | 全出典 | 担当 | 確認者 | 未確認事項 |
| --- | --- | --- | --- | --- | --- |
| `chess-hall@1` | `catalog/scenes/chess-hall.md` | `game-boy-and-proteins#empty-hall`、`#full-hall`、`#three-hundred`、`#three-million`、`#ten-thousand-times` | 書き手 | 確認者 | 出典ごとの開始画 |

`-evaluation.draft.md` は試作のファイル名。正式MDと同じスロットとして扱う。[計画書の3例](../../../../spec/.todo/explain-episode-templates-2026-12-31.md#シーン説明mdの書式案)は、無人配置・台本・映像の記述を比べるために使う。

## 照合結果を引き渡す

作業表の項目に、各出典の開始画、特徴が出る拍か作品時刻、見えたもの、操作と結果、未確認の項目を添える。記録の時刻が作品全体か場面内かを明示する。静止状態の対象には全景と主役の寄りを残す。確認画像や一時索引の結果は `verification-reports/` に置く。生成画像へのリンクは下書きと確認記録に残す。完成MDには、原本リンク・場面ID・拍・時刻など、別の作業環境でも画を探せる手掛かりを載せる。

試写データがない場合は、原本で裏付けられた事実まで書き、画や操作の状態は未確認とする。サーバーや共有の描画枠を待つ場合も、下書きと確認待ちの箇所を引き渡せる。実際に再生・試写していない項目を本登録済みとして扱わない。

## 検索を採点する

候補に対象と紛らわしい別の場面・部品を入れる。同じ登録を更新する場合は、旧版を候補に足さず新しい本文で置き換える。作品名や項目名を含まない正例と、別の候補に合う類似例を少なくとも1問ずつ使う。候補集合、文、正解ID、対象ID、それぞれの順位、開いた出典を保存する。全文用に短い語句へ直した場合は、その語句も保存する。

- 正例は期待したIDが上位3件にあることを合格の目安にする。類似例は別の正解が対象より上位に来ることを確かめる。正解の候補が入っていない試験は順位の根拠から外す。
- まず `fromNote` で題・別名・`向く` が取れ、出典や比較が埋め込み用テキストに漏れていないことを確かめる。レビュー中は `indexText` と `textSearch` を使った一時全文索引で確認できる。実ベクトル単独の順位は `bun scripts/search.ts vector '<用途文>' --limit 10`、全文単独は `bun scripts/search.ts text '<語句>' --limit 10` で見る。いずれも既存索引を読む。`find` の併用順位と、取得できなかった実ベクトルの順位は別に記録する。
- 「選び分け」や制約の語も全文に当たる。類似例で対象が先頭になったら、同じ候補と文で本文の修正前後を比べる。現時点で正しく誘導できない検索は結果を残して検収に回す。

### 下書きを一時索引で試す

リポジトリの根から実行する。`files` の1つ目に更新候補、続けて正解や紛らわしい候補を入れる。下書きを既存MDの後継として評価するときは、1つ目の名前を正式な索引IDに合わせる。

```sh
bun - <<'EOF'
import { fromNote } from './scripts/notes/documents';
import { indexText, textSearch } from './scripts/notes/search';
import { openWriter } from './scripts/sqlite';

const files = [
  ['scenes/chess-hall', 'catalog/scenes/chess-hall-evaluation.draft.md'],
  ['props/chessgame', 'catalog/props/chessgame.md'],
  ['props/chessrows', 'catalog/props/chessrows.md'],
];
const docs = await Promise.all(files.map(async ([id, path]) =>
  fromNote(id, await Bun.file(path).text())
));
using writer = openWriter(':memory:');
indexText(writer.db, docs);
for (const query of ['対局時計 中央通路', '盤 駒 一手ずつ']) {
  console.log(query, textSearch(writer.db, query, 10).map(({ name }) => name));
}
EOF
```

## 登録と図鑑への接続を確かめる

1. **登録済み解説の更新**　正式IDと候補の本文を [既存の `faultsOf`](../../../../scripts/notes/faults.ts) に渡して検査する。`bun scripts/notes.ts scenes/<名前>` で確認する場合は、候補が正式名の `.draft.md` か確認する。このコマンドは合格した下書きの名前を変更することがあるので、下書きの評価だけなら `faultsOf` を使う。正式登録後は `find --scope template` で版付きIDを引き、解説から展開できることを確認する。
2. **新しい台本・映像の図鑑項目**　`fromNote` で本文の形式を照合する。既存の説明文検査は未登録の図鑑IDを扱わない。通常の `find` は `scenes/` を除き、`find --scope template` は登録済み解説の許可一覧だけを検索する。`text` と `vector` は索引に入ったMDを引ける。図鑑での検索対応の合格には、使う検索経路で項目を引き、結果から同じ項目IDと出典を実際に開けることが必要。経路が未対応なら、文章・一時索引の成績は残し、図鑑検索の公開は保留する。
3. **共有索引を更新する担当**　依頼に本登録が含まれ、対象の文章と検索経路を確認したら [既存の登録手順](../../../../docs/catalog.md#説明文を1件だけ登録する)を使う。下書きを共有索引に登録しない。索引更新、正例と類似例の順位、開いた出典を記録する。

