import { RotateCcw, Shuffle } from "lucide-react";
import {
	initial,
	type Settings,
	type WalkArea,
	type WalkLand,
} from "@shared/stage/backdrops";
import type { Backdrop } from "@shared/stage/gallery";
import { Choice } from "./preview-controls";

const visionNames: Record<Settings["space"]["vision"], string> = {
	none: "標準",
	anime: "アニメ",
	manga: "漫画",
	hologram: "ホログラム",
	wireframe: "ワイヤーフレーム",
	code: "Code",
	pixel: "ドット絵",
	voxel: "ボクセル",
	rust: "錆",
	metal: "メタル",
	flame: "火",
	water: "水",
	earth: "土",
	wind: "風",
	thunder: "雷",
	dark: "闇",
	light: "光",
};
const times = {
	auto: "自動",
	dawn: "夜明け",
	morning: "朝",
	day: "日中",
	evening: "夕方",
	sunset: "夕焼け",
	dusk: "薄暮",
	night: "夜",
	midnight: "深夜",
};
const automatic = { auto: "おまかせ" };
const areas: { [K in WalkLand]: Record<WalkArea<K>, string> } = {
	nature: {
		...automatic,
		seaside: "海沿い",
		valley: "谷",
		highland: "高原",
		mountain: "山あい",
	},
	cyberpunk: {
		...automatic,
		neon: "ネオン街",
		avenue: "商業大通り",
		backstreet: "住宅の裏通り",
		market: "夜市",
		quay: "岸壁と橋",
		arcade: "屋内の繁華街",
		station: "駅",
	},
	steampunk: {
		...automatic,
		galerie: "石の商店街",
		portes: "門の続く通り",
		ruelle: "坂の路地",
		place: "機械の広場",
		quai: "運河岸",
	},
	edo: { ...automatic, omote: "表通り", wells: "井戸への寄り道" },
	spacestation: {
		...automatic,
		lift: "エレベーターの広場",
		view: "展望の通り",
		homes: "住宅地",
		shops: "商店街",
		works: "工場",
		engine: "エンジニア室",
		farm: "農業プラント",
		water: "水プラント",
		aquaria: "養殖の水槽",
		woods: "空気の森",
		waterwall: "水の壁の回廊",
		clinic: "病院",
	},
	hangar: {
		...automatic,
		gantry: "格納庫の通路",
		floor: "格納庫の床",
		guns: "砲塔の廊下",
		command: "指揮所",
		scrap: "廃棄所",
	},
	garden: {
		...automatic,
		gate: "門と延段",
		court: "縁側と石庭",
		pond: "池と石橋",
		pagoda: "五重塔",
		bamboo: "竹林",
		cedars: "巨木としめ縄",
	},
	tiny: {
		...automatic,
		bedroom: "寝室",
		kids: "子供部屋",
		study: "書斎",
		living: "リビングルーム",
		kitchen: "台所",
		entry: "玄関",
		garden: "朝露の庭",
	},
};

export function SceneryControls({
	theme: { id, name },
	settings,
	change,
	restart,
}: {
	theme: Backdrop;
	settings: Settings;
	change(next: Settings): void;
	restart(): void;
}) {
	const { walk, train, submarine, flight } = settings;
	const land = walk.land;
	function update<K extends keyof Settings>(
		theme: K,
		patch: Partial<Settings[K]>,
	) {
		change({ ...settings, [theme]: { ...settings[theme], ...patch } });
	}
	return (
		<aside className="scenery-controls" aria-label={name + "の設定"}>
			<div className="settings-heading">
				<h2>背景の設定</h2>
				<button
					type="button"
					onClick={() => change({ ...settings, [id]: initial[id] })}
				>
					<RotateCcw className="icon" />
					初期設定に戻す
				</button>
			</div>
			<div className="scenery-fields">
				{id === "walk" && (
					<>
						<Choice
							label="ロケーション"
							choices={{
								nature: "自然",
								cyberpunk: "サイバーパンク",
								steampunk: "スチームパンク",
								edo: "江戸",
								spacestation: "宇宙ステーション",
								hangar: "整備ドック",
								garden: "日本庭園",
								tiny: "小人の散歩",
							}}
							value={land}
							onChange={(land) => update(id, { land })}
						/>
						<Choice<string>
							label={land === "edo" ? "道順" : "地形"}
							choices={areas[land]}
							value={walk[land]}
							onChange={(area) => update(id, { [land]: area })}
						/>
						<Choice
							label="移動"
							choices={{
								walk: "徒歩",
								jog: "ジョギング",
								bike: "ロードバイク",
							}}
							value={walk.pace}
							onChange={(pace) => update(id, { pace })}
						/>
					</>
				)}
				{id === "train" && (
					<Choice
						label="景色"
						choices={{
							...automatic,
							city: "都市部",
							suburb: "住宅地",
							mountains: "山",
							fields: "田園",
							sea: "海",
							industry: "工業地帯",
						}}
						value={train.landscape}
						onChange={(landscape) => update(id, { landscape })}
					/>
				)}
				{id === "submarine" && (
					<>
						<Choice
							label="行き先"
							choices={{
								...automatic,
								city: "海底都市",
								ancient: "古代都市",
								abyss: "深海の崖",
								galleon: "帆船",
								warship: "軍艦",
								alien: "宇宙船",
								volcano: "海底火山",
								reef: "サンゴ礁",
							}}
							value={submarine.sight}
							onChange={(sight) => update(id, { sight })}
						/>
						<Choice
							label="水の透明度"
							choices={{ clear: "澄んだ水", normal: "ふつう", murky: "にごり" }}
							value={submarine.water}
							onChange={(water) => update(id, { water })}
						/>
					</>
				)}
				{id === "flight" && (
					<Choice
						label="地形"
						choices={{
							...automatic,
							clouds: "雲海",
							ocean: "海",
							archipelago: "南国・諸島",
							desert: "砂漠",
							glacier: "氷河",
							volcano: "火山地帯",
						}}
						value={flight.land}
						onChange={(land) => update(id, { land })}
					/>
				)}
				{id !== "space" && (
					<Choice
						label="時刻"
						choices={times}
						value={settings[id].time}
						onChange={(time) => update(id, { time })}
					/>
				)}
				{(id === "train" || id === "walk") && (
					<>
						<Choice
							label="季節"
							choices={{
								auto: "自動",
								spring: "春",
								summer: "夏",
								autumn: "秋",
								winter: "冬",
							}}
							value={settings[id].season}
							onChange={(season) => update(id, { season })}
						/>
						<Choice
							label="天候"
							choices={{
								auto: "自動",
								clear: "快晴",
								fine: "晴れ",
								cloudy: "曇り",
								drizzle: "小雨",
								rain: "雨",
								fog: "霧",
								snow: "雪",
							}}
							value={settings[id].weather}
							onChange={(weather) => update(id, { weather })}
						/>
					</>
				)}
				<Choice
					label="シェーダー"
					choices={visionNames}
					value={settings[id].vision}
					onChange={(vision) => update(id, { vision })}
				/>
			</div>
			<button
				type="button"
				className="tool"
				onClick={
					id === "walk" ? () => update(id, { again: walk.again + 1 }) : restart
				}
			>
				<Shuffle className="icon" />
				{id === "walk" ? "別の道を歩く" : "別の景色を試す"}
			</button>
		</aside>
	);
}
