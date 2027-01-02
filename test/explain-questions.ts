/** Scope v1. Required choices for new requests, required state for edits,
 * missing input or capability for the two non-mutating groups. Never index this file. */
const groups = [
	`mug マグカップを立体で観察したい
kettle やかんの注ぎ口の形を見せて
chest 木箱を斜めから見せて
bascule-bridge 鋼の跳ね橋の全景
dutch-canal 木製の跳ね橋の全体像
station-hall 駅舎の中で改札を眺める
station-platform 現代の駅のホームを見せて
cockpit 旅客機の操縦室を見学させて
waterfall-basin 滝つぼに寄ってみたい
clearance 船と橋の高さを模式図で解説して
sky 春分の太陽高度を調べる
town 七つの橋の問題を解説して
gears 19に1を足す繰り上がりを見せて
bridges 七つの橋の街を立体で
mug マグの中を真上から見たい
chest 宝箱のふたを上げて
kettle ケトルを見せてほしい
station-platform 鉄道駅のプラットフォームを観察
waterfall-basin 滝の正面はどんな景色
dutch-canal 運河の木の橋を見せて`,
	`clearance 大きな船を通すため道路が上がる理由
cockpit パイロットが飛行中に操作する場所
station-hall 切符を通して駅に入る場所を見学
station-platform 鉄道の乗客が列車を待つところ
mug 持ち手付きでコーヒーを飲む器
kettle 湯を沸かして注ぐ道具はどんな形
chest 蝶番で上の蓋を動かす収納箱
waterfall-basin 水が崖から落ちるところを下から見たい
bascule-bridge 左右の橋桁が持ち上がる仕組みを開いて見せて
dutch-canal オランダ風の片側だけ上がる橋
sky 夏至に昼が長くなるわけ
town ケーニヒスベルクで全部を一度だけ渡れるかな
gears 99の次の数を爪で送るには
clearance 船のマストが橋に当たらないようにする原理
mug 温かい紅茶を飲む取っ手のあるカップ
chest ふたが付いた木の収納容器の中を見せて
cockpit 機長と副操縦士が並ぶ場所を見せて
station-hall 駅で乗車券をチェックする場所へ
kettle お湯を注ぐ金属製の薬缶の形
waterfall-basin 落水のそばの滝壺へ移動したい`,
	`mug,kettle カップとやかんを並べる
kettle,chest ケトルの隣に木箱を置いて
mug,chest マグと宝箱を机に置く
mug,kettle,chest やかんとマグと木箱を並べて
flight,airliner 飛行機を外側から見たい
bascule-bridge,dutch-canal 木と鋼の跳ね橋を比較したい
ratio,table 歯数16と32の歯車の回転数を表にして
ratio,pair 20枚歯と40枚歯を噛み合わせて立体で見せる
ratio,table,pair 12対30の歯車を表と立体で見せて
route,network A-B B-C C-D D-E を一筆で通れるか経路図で説明
route,network 廊下は玄関-教室 教室-図書室 図書室-玄関。全部一回ずつ歩ける？
delta,table 価格の差を表にして。芋 80 120 円
delta,bars 先月と今月の値段を棒グラフにして。米 300 320 円
delta,table,bars 瓜 40 60 円 の変化を表と棒グラフで
flight,airliner 旅客機の外観を上から観察
bascule-bridge,dutch-canal 鋼鉄の可動橋と木製の可動橋の違い
ratio,table 18枚と54枚の歯数比を一覧で
ratio,pair 歯付き円盤14と28を立体でかみ合わせる
mug,kettle 薬缶の左にマグカップ
route,network 経路図で一筆書きの判定 A-B A-B B-C C-A`,
	`mug/ear=none 取っ手をなくして
mug/view=above 真上からの視点に
mug/+kettle 右にやかんも置いて
mug/full=yes いっぱいまで注いで
chest/open=yes 蓋を持ち上げて
chest/view=above 上からのぞきたい
kettle/+mug 隣にカップも足して
kettle/view=side 横から眺めたい
bascule-bridge/open=yes レバーで開いて
bascule-bridge/view=above 上空から見る
bascule-bridge/+dutch-canal 木製のものと比較して
dutch-canal/open=yes 橋を開いて見せて
station-platform/+station-hall 改札の所に移動して
station-platform/built=1900 1900年の姿にして
flight/+cockpit 操縦席に入りたい
waterfall-basin/view=close-to-the-pool 水面に近づいて
waterfall-basin/view=lookUpHere ここから上を向く
ratio/others=36 大きい方を36枚歯に
ratio/teeth=18 駆動側を18に変更
clearance/+bascule-bridge 鋼の立体模型に切り替えて`,
	`target それをもう一個足す
target 片方を上から見せて
target あの器を大きくして
target こっちを消す
target 選んだ道具を動かして
target さっきの物の向きを変えて
target その隣に置いて
target そちらの方を除いて
target これだけ残そう
target それの形を変える
connections 廊下を全部一度ずつ通れる？
connections うちの町の橋は全部一筆で渡れるかな
connections 校内を一筆書きしたい
connections 道路を一度ずつ通れるか計算して
connections 理科室と職員室の経路を判定して
data 先月の野菜と値段を比較したい
data 売上の増減を表にして
data 前年比を棒グラフで示して
teeth 歯車の回転比を求めたい
teeth 噛み合った2枚の歯数比を表にする`,
	`collision 木箱の蓋と壁の干渉を計算
collision カップ同士はぶつかる？
collision やかんを落とすと破損しますか
flow 滝の流量を数値で求めたい
flow マグの水がこぼれる量を計算
flow やかんに何リットル入るか
flow カップの容量を知りたい
weather 駅の明日の天気予報
weather 夏至の気温を教えて
weather 冬の降雪量の予想を出して
arrival 次の電車の到着時刻は
arrival ホームに列車がやって来るところを再生
arrival 駅に到着する電車を動かして
other 細胞分裂を動かして
other 月の満ち欠けを見せて
other 海底火山の噴火を再現
other 日本語をフランス語に翻訳
other 恐竜が走るアニメーション
other 太陽系の全惑星を並べる
other 木星の質量を計算`,
];
export const questions = groups.map((group) =>
	group.split("\n").map((line) => {
		const at = line.indexOf(" ");
		return { expected: line.slice(0, at), question: line.slice(at + 1) };
	}),
);
