import { courtSpecs } from "./templates/court";
import { roomSpecs } from "./templates/rooms";
import { check } from "./protocol";

type Role = "calc" | "display" | "stage" | "prop" | "lesson";
type Rule =
	| readonly string[]
	| { min: number; max: number; step: number; initial: number };
export type Spec = {
	title: string;
	role: Role;
	words: string;
	example: string;
	fields?: Record<string, Rule>;
	views?: string[];
	source?: string;
	needs?: string[];
	axis?: string;
	from?: string[];
	action?: string;
	opening?: { part: string; viaPart: boolean };
	parts?: string[];
	condition?: string;
};
const number = (min: number, max: number, initial: number, step = 1) => ({
	min,
	max,
	step,
	initial,
});
const share = { views: ["wide", "above", "side"] };
const lift = {
	...share,
	axis: "lift",
	fields: { open: ["no", "yes"], occupied: ["no", "yes"] },
	action: "drawbridge.open/close",
	opening: { part: "drawbridge", viaPart: true },
	parts: ["drawbridge", "gap"],
};
const station = {
	axis: "station",
	fields: {
		built: ["now", "1900", "1950", "1980"],
		seen: ["now", "1900", "1950", "1980"],
	},
};
const parts = {
	drive: {
		role: "lesson",
		title: "4輪ラジコンの走行",
		words:
			"4輪ラジコン 四輪ラジコン ラジコンカー 左折 右折 直進 操舵 床の摩擦係数",
		example: "4輪ラジコンを左折させて",
		condition:
			"前輪操舵と摩擦係数2通りの走行記録の比較。実機性能の推定は対象外。",
	},
	sky: {
		role: "lesson",
		title: "地軸と季節",
		words: "地軸 緯度 太陽高度 昼の長さ 夏至 冬至 春分 秋分 南緯 北緯 季節",
		example: "地軸をまっすぐに",
	},
	town: {
		role: "lesson",
		title: "七つの橋",
		words: "ケーニヒスベルク 七つの橋 7つの橋 オイラー 橋を渡る 橋",
		example: "中央の橋を外して",
	},
	gears: {
		role: "lesson",
		title: "十進の歯車",
		words: "繰り上がり 繰り上げ 爪 足し算 計算機 1を足す 1足す",
		example: "999に1を足すと",
	},
	ratio: {
		role: "calc",
		title: "歯車の回転比",
		condition: "teeth と others は両方必須。指定がなければ聞き返す。",
		words: "歯車 歯数 歯付き ギア 枚歯 回転数 回転比 歯数比 噛み合 かみ合 円盤",
		example: "歯車の回転比を表に",
		fields: {
			kind: ["pair"],
			teeth: number(8, 60, 12),
			others: number(8, 80, 24),
		},
	},
	pair: {
		...share,
		role: "display",
		title: "歯車対",
		condition: "両方10〜48枚の時だけ。回転比の解説では表と別手順で表示。",
		words: "歯車 歯数 歯付き ギア 枚歯 回転 かみ合 噛み合 円盤",
		example: "歯車を立体で回して",
		source: "props/gears@3",
		needs: ["ratio"],
		from: ["ratio"],
		axis: "ratio",
		parts: ["driven", "driver"],
	},
	route: {
		role: "calc",
		title: "一筆書きの判定",
		condition:
			"g1が必要。地点追加はinvokeにnameとvia（既存の地点名の配列）を指定。",
		words: "経路 一筆 廊下 道路 通路 一度ずつ 一回ずつ つなぐ",
		example: "道を一度ずつ通れる？",
		fields: { data: ["g1"] },
		action: "addPlace(name,via)",
	},
	network: {
		role: "display",
		title: "経路図",
		words: "経路 一筆 廊下 道路 通路 一度ずつ 一回ずつ つなぐ",
		example: "廊下の経路をたどる",
		needs: ["route"],
		from: ["route"],
		axis: "route",
	},
	delta: {
		role: "calc",
		title: "差額と変化率",
		condition: "d1が必要。",
		words: "値段 価格 売上 前年 先月 今月 増減 差額 差分 円 比率",
		example: "表の増減を計算",
		fields: { data: ["d1"] },
	},
	bars: {
		role: "display",
		title: "棒グラフ",
		words: "棒グラフ 棒状 グラフ 可視化 チャート",
		example: "今月の価格をグラフに",
		needs: ["delta"],
		from: ["delta"],
	},
	table: {
		role: "display",
		title: "数値表",
		words: "表 一覧 数値 回転数 歯数比 差額",
		example: "結果を表にする",
		from: ["ratio", "delta", "route"],
	},
	clearance: {
		role: "display",
		title: "船と橋のすき間",
		words:
			"船が通 船のマスト 通船 高さ 道路 船 橋桁 マスト 通過 空間 側面図 船舶",
		example: "船が通るときに道を上げるのはなぜ？",
		parts: ["gap"],
	},
	"bascule-bridge": {
		...lift,
		role: "stage",
		title: "鋼の跳ね橋",
		words:
			"跳ね橋 可動橋 鋼鉄 跳開橋 開閉 橋を開 両側 左右 鋼 レバー 道路 橋桁",
		example: "鋼の跳ね橋を開けて",
		source: "stages/bascule-bridge@2",
	},
	"dutch-canal": {
		...lift,
		role: "stage",
		title: "木の跳ね橋",
		words: "跳ね橋 跳開橋 可動橋 オランダ 木製 運河 片側 木の橋 木の レバー",
		example: "木製の跳ね橋を動かして",
		source: "stages/dutch-canal@2",
	},
	mug: {
		...share,
		role: "prop",
		title: "マグカップ",
		words: "マグ カップ コップ 取っ手 陶器 持ち手 紅茶 コーヒー 飲む 器",
		example: "マグカップを上から見たい",
		source: "props/mug@2",
		fields: {
			ear: ["round", "none"],
			drink: ["tea", "green-tea", "coffee", "milk", "water"],
			full: ["no", "yes"],
			high: number(0.06, 0.14, 0.095, 0.001),
		},
		parts: ["ear"],
	},
	kettle: {
		...share,
		role: "prop",
		title: "やかん",
		words: "やかん ケトル 薬缶 注ぎ口 お湯 湯を 沸か 注ぐ",
		example: "やかんを横から見たい",
		source: "props/kettle@2",
		fields: { high: number(0.18, 0.34, 0.24, 0.001) },
	},
	chest: {
		...share,
		role: "prop",
		title: "木箱",
		words: "木箱 宝箱 収納 蓋 ふた フタ 蝶番 箱 ヒンジ",
		example: "木箱のふたを開いて",
		source: "props/chest@4",
		fields: { open: ["no", "yes"], wide: number(0.25, 1.1, 0.6, 0.01) },
		action: "open/close",
		opening: { part: "lid", viaPart: false },
		parts: ["lid", "hinge"],
	},
	"station-platform": {
		...station,
		role: "stage",
		views: ["wide", "above"],
		title: "駅のホーム",
		words: "駅 ホーム プラットフォーム 鉄道 列車を待 駅の屋根 乗り場",
		example: "昔の駅のホームを見たい",
		source: "stages/station-platform@7",
	},
	"station-hall": {
		...station,
		role: "stage",
		views: ["at-the-gates", "wide"],
		title: "駅の改札",
		words: "駅舎 駅の中 改札 切符 乗車券 駅に入",
		example: "駅の改札から見たい",
		source: "stages/station-hall@1",
	},
	flight: {
		...share,
		role: "stage",
		title: "飛行中の外観",
		words: "飛行機 旅客機 機外 外観 機体 空を飛",
		example: "旅客機を外から見たい",
		needs: ["airliner"],
		source: "stages/flight@1",
	},
	airliner: {
		role: "prop",
		title: "旅客機",
		words: "飛行機 旅客機 機外 外観 機体 空を飛",
		example: "飛行機の翼を見る",
		needs: ["flight"],
		source: "props/airliner@1",
	},
	cockpit: {
		role: "stage",
		title: "操縦室",
		words: "操縦室 操縦 パイロット コックピット 機長 副操縦 運転席 計器",
		example: "操縦室に入って",
		views: ["from-the-door", "panel"],
		source: "stages/cockpit@2",
	},
	"waterfall-basin": {
		role: "stage",
		title: "滝つぼ",
		words: "滝 壺 滝壺 滝つぼ 崖から落 落水 水面",
		example: "滝つぼに近づいて",
		views: ["wide", "close-to-the-pool", "lookUpHere"],
		source: "stages/waterfall-basin@2",
	},
	bridges: {
		...share,
		role: "prop",
		title: "七つの橋の街",
		words: "七つの橋 街並み ケーニヒスベルク 立体地図 街の模型",
		example: "七つの橋の街を立体で見たい",
		source: "props/bridges@1",
		fields: { scene: ["old-town", "to-lines", "seven-lines", "six-lines"] },
	},
} satisfies Record<string, Spec>;
const catalog = { ...parts, ...courtSpecs, ...roomSpecs };
export type Key = keyof typeof catalog;
export const keys = Object.keys(parts) as Key[];
export function spec(k: string): Spec {
	check(Object.hasOwn(catalog, k), "対象が登録されていません。");
	return catalog[k as Key];
}
export const deskItems: Key[] = ["mug", "kettle", "chest"];
export const stamp = (k: Key) =>
	(spec(k).source ?? "explain/" + k + "@1") + "/ops1/calc1/view1";
export function valuesFor(key: Key, given: Record<string, unknown>) {
	const allowed = spec(key).fields ?? {};
	check(
		Object.keys(given).every((k) => Object.hasOwn(allowed, k)),
		"変更できない項目があります。",
	);
	const result: Record<string, string | number> = {};
	for (const [k, r] of Object.entries(allowed)) {
		const v = Object.hasOwn(given, k)
			? given[k]
			: "min" in r
				? r.initial
				: r[0];
		if ("min" in r)
			check(
				typeof v === "number" &&
					v >= r.min &&
					v <= r.max &&
					Math.abs(v / r.step - Math.round(v / r.step)) < 1e-6,
				k + " の範囲は " + r.min + "〜" + r.max + " です。",
			);
		else check(typeof v === "string" && r.includes(v), "選べない値です。");
		result[k] = v as string | number;
	}
	if (spec(key).axis === "lift")
		check(
			result.open !== "yes" || result.occupied !== "yes",
			"橋の上に物があります。通路を空けてから開いてください。",
		);
	if (spec(key).axis === "station")
		check(
			String(result.built) <= String(result.seen),
			"建設前の駅は表示できません。",
		);
	return result;
}
