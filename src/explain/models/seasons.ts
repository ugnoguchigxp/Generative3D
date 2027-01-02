import { operations } from "../core/protocol";
import type { Domain } from "../core/session";
/** Geometry of a circular orbit, parallel light, no refraction. Time is local solar time. */
export type Sky = {
	topic: "sky";
	ground: boolean;
	tilt: number;
	lat: number;
	phase: number;
	hour: number;
};
export const rad = Math.PI / 180;
export function observe({ tilt, lat, phase, hour }: Omit<Sky, "ground">) {
	const declination = Math.asin(Math.sin(tilt * rad) * Math.sin(phase * rad));
	const phi = lat * rad;
	const noon = 90 - Math.abs(lat - declination / rad);
	const altitude =
		Math.asin(
			Math.max(
				-1,
				Math.min(
					1,
					Math.sin(phi) * Math.sin(declination) +
						Math.cos(phi) *
							Math.cos(declination) *
							Math.cos((hour - 12) * 15 * rad),
				),
			),
		) / rad;
	const daylight =
		(24 / Math.PI) *
		Math.acos(
			Math.min(1, Math.max(-1, -Math.tan(phi) * Math.tan(declination))),
		);
	return {
		declination,
		noon,
		altitude: Math.abs(altitude) < 1e-9 ? 0 : altitude,
		daylight,
	};
}

export const seasons = ["春分", "夏至", "秋分", "冬至"];
export const latName = (lat: number) =>
	lat === 0 ? "赤道" : (lat < 0 ? "南緯" : "北緯") + Math.abs(lat) + "°";
export const clock = (h: number) =>
	[Math.floor(Math.round(h * 60) / 60), Math.round(h * 60) % 60]
		.map((v) => String(v).padStart(2, "0"))
		.join(":");
export const elevation = (v: number) => `${Math.round(v * 100) / 100}°`;

const op = operations<Sky>();
export const sky: Domain<Sky> = {
	initial: () => ({
		topic: "sky",
		tilt: 23.44,
		lat: 35,
		phase: 90,
		hour: 12,
		ground: false,
	}),
	commands: {
		lat: op.number("緯度（南緯は負）", -60, 60, 1, (m, lat) =>
			lat === m.lat ? m : { ...m, lat },
		),
		tilt: op.number("地軸の傾き（まっすぐは0度）", 0, 30, 0.01, (m, tilt) =>
			m.tilt === tilt ? m : { ...m, tilt },
		),
		phase: op.number(
			"春分0・夏至90・秋分180・冬至270、半年後は現在+180を360で割った余り",
			0,
			270,
			90,
			(m, phase) => (m.phase === phase ? m : { ...m, phase }),
		),
		hour: op.number(
			"真太陽時",
			0,
			24,
			0.01,
			(m, hour) => ({ ...m, hour }),
			true,
		),
		view: op.choice(
			"地上ground・宇宙globe",
			["ground", "globe"],
			(m, v) => ({ ...m, ground: v === "ground" }),
			true,
		),
	},
	at: (m, hour, alignWith) => ({
		...m,
		hour,
		ground: alignWith?.ground ?? m.ground,
	}),
	timeline: (m) => ({
		position: m.hour,
		end: 24,
		step: 0.01,
		rate: 1.6,
		loop: true,
		format: clock,
	}),
	context: (m) =>
		`${seasons[m.phase / 90]}・${latName(m.lat)}・傾き${m.tilt}°・${clock(m.hour)}・${m.ground ? "地上" : "宇宙"}`,
	summary: (m) => {
		const v = observe(m);
		return `${latName(m.lat)}　太陽高度 ${v.altitude < 0 ? "地平線の下" : elevation(v.altitude)}　昼の長さ ${clock(v.daylight)}`;
	},
	describe(m, focus) {
		const v = observe(m);
		const now =
			m.hour === 12
				? ""
				: v.altitude < 0
					? "今は太陽が地平線の下です。"
					: `今の太陽高度は${elevation(v.altitude)}です。`;
		const result = `${latName(m.lat)}での正午の太陽高度は${elevation(v.noon)}です。${now}昼の長さは${clock(v.daylight).replace(":", "時間")}分です。`;
		if (focus === "result") return result;
		if (focus === "hint")
			return "緯度を南北で入れ替え、正午の太陽高度と昼の長さを見比べてみましょう。";
		const d = v.declination / rad;
		const angle = 90 - Math.abs(m.lat);
		const why =
			m.tilt === 0
				? "地軸をまっすぐにすると、同じ緯度では一年中、太陽が同じ通り道をたどります。"
				: Math.abs(d) < 1e-6
					? "太陽が赤道の真上を通り、南北の同じ緯度で正午の太陽高度がそろいます。"
					: `地軸の傾きで太陽が真上を通るのは${latName(Math.round(d * 100) / 100)}です。${latName(m.lat)}では春分に比べて、正午の太陽は${Math.abs(v.noon - angle) < 1e-8 ? "同じ高さにあり" : v.noon > angle ? "高く" : "低く"}、昼は${m.lat === 0 ? "同じ長さです" : v.daylight > 12 ? "長くなります" : "短くなります"}。`;
		return (
			(focus === "steps"
				? "正午の高度は、90°から観測緯度と太陽の直下点の緯度の差の絶対値を引いて求めます。"
				: why) +
			"\n\n" +
			result
		);
	},
	playText: () =>
		"一日の太陽の動きを追います。比較中の二地点は同じ太陽時で進みます。",
	clarify: "緯度、地軸の傾き、季節、時刻のどれをどう変えるか指定してください。",
	unsupported:
		"季節、緯度、地軸の傾き、時刻と太陽の高さの関係を試せます。天気や気温の予測はできません。",
	unavailable: "時刻を選択してください。",
};
