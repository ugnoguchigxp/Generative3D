import { shot, limits, type Shot } from "../../../film/solar";
import {
	bodies,
	names,
	wrap,
	type Name,
} from "../../../src/algorithms/solar/bodies";
import { eclipses, passage, type EventName } from "../../../film/solar/eclipse";
import { records } from "../../../film/solar/observations";
import { systems, type System } from "../../../film/solar/orbits";
export const el = <E extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as E;
export type Tab = "one" | "record" | "eclipse" | "system";
export function defaults(tab: Tab, key: string) {
	switch (tab) {
		case "system":
			return {
				...shot(key as System),
				lat: 49,
				lon: 10,
				guide: 1,
				displayScale: 50,
				fill: 0.19,
			};
		case "eclipse": {
			const event = key as EventName;
			const s = shot(eclipses[event][0]);
			return {
				...s,
				event,
				lon: 0,
				lat: 4,
				sunLon: 0,
				sunLat: 0,
				minutes: event === "io" ? 69 : event === "lunar" ? 100 : 0,
				clouds: s.clouds * 0.25,
				fill: 0.065,
				diameter: 0.68,
				offsetY: -0.08,
				guide: 0.86,
				guideFill: 0.35,
			};
		}
		case "record":
			return {
				...shot(key as "io" | "earth"),
				observation: true,
				guide: 0.85,
				minuteUT: key === "earth" ? 0 : 930,
			};
		default:
			return shot(key as Name);
	}
}
function options(
	values: Record<string, string>,
	selected: string,
	label: string,
	id: string,
) {
	return `<label>${label}<select id="${id}">${Object.entries(values)
		.map(
			([key, text]) =>
				`<option value="${key}" ${key === selected ? "selected" : ""}>${text}</option>`,
		)
		.join("")}</select></label>`;
}
const sites: Record<string, [number, number]> = {
	日本: [139.69, 35.69],
	ウーメラ: [136.8, -31.2],
	パリ: [2.35, 48.86],
	太平洋: [-163, 0],
	アフリカ: [20, 8],
	北米: [-100, 37],
	南米: [-62, -14],
	豪州: [136, -31],
	北極: [0, 90],
	南極: [0, -90],
};
export function panel(
	tab: Tab,
	s: Shot,
	change: (key: string) => void,
	draw: () => void,
) {
	const system = tab === "system",
		obs = s.observation;
	const choices = system
		? systems
		: obs
			? { earth: "月から見た地球", io: "地球から見たイオ" }
			: tab === "eclipse"
				? Object.fromEntries(
						Object.entries(eclipses).map(([key, x]) => [key, x[2]]),
					)
				: Object.fromEntries(
						names.map((name) => [
							name,
							bodies[name].label +
								"　" +
								name[0]!.toUpperCase() +
								name.slice(1),
						]),
					);
	const name = s.event === "none" ? s.body : s.event;
	el("source").innerHTML =
		options(
			choices,
			name,
			system
				? "中心と軌道"
				: obs
					? "2026年1月1日　観測者と対象"
					: tab === "eclipse"
						? "影を受ける天体"
						: "天体を選ぶ",
			"choice",
		) +
		(system
			? ""
			: options(
					{
						auto: "計算モデル　自動",
						"0": "計算モデル　遠景",
						"1": "計算モデル　全景",
						"2": "計算モデル　接写",
						glb: "完成 GLB　再照明",
					},
					s.data === "model" ? String(s.detail) : s.data,
					"表示データ",
					"data",
				));
	const choice = el<HTMLSelectElement>("choice");
	choice.onchange = () => change(choice.value);
	if (!system) {
		const mode = el<HTMLSelectElement>("data");
		mode.onchange = () => {
			s.data =
				mode.value === "glb" || mode.value === "auto" ? mode.value : "model";
			if (s.data === "model") s.detail = Number(mode.value) as Shot["detail"];
			draw();
		};
	}
	const dest = el("settings");
	dest.replaceChildren();
	const sync: (() => void)[] = [];
	const shortcuts = document.createElement("div");
	shortcuts.className = "group jumps";
	if (!system) dest.append(shortcuts);
	const group = (label: string, open = true) => {
		const section = document.createElement("section"),
			details = document.createElement("details");
		details.open = open;
		details.innerHTML = `<summary>${label}</summary>`;
		section.append(details);
		dest.append(section);
		if (!system) {
			const link = document.createElement("button");
			link.textContent = label
				.split("・")[0]!
				.split("と構図")[0]!
				.split("　")[0]!;
			link.onclick = () => {
				details.open = true;
				section.style.scrollMarginTop = shortcuts.offsetHeight + "px";
				section.scrollIntoView({ block: "start" });
			};
			shortcuts.append(link);
		}
		return details;
	};
	const action = (to: HTMLElement, buttons: Record<string, () => void>) => {
		const g = document.createElement("div");
		g.className = "group";
		for (const [label, fn] of Object.entries(buttons)) {
			const b = document.createElement("button");
			b.textContent = label;
			b.onclick = () => {
				fn();
				update();
				draw();
			};
			g.append(b);
		}
		to.append(g);
	};
	function slider(
		to: HTMLElement,
		key: keyof typeof limits,
		label: string,
		step = 0.01,
		range: readonly [number, number] = limits[key],
	) {
		const line = document.createElement("div");
		const [min, max] = range;
		line.innerHTML = `<div class="line"><label for="${key}">${label}</label><input type="number" aria-label="${label} 値" id="${key}-n"></div><input type="range" id="${key}">`;
		to.append(line);
		const number = el<HTMLInputElement>(key + "-n"),
			slide = el<HTMLInputElement>(key);
		for (const input of [number, slide])
			Object.assign(input, { min, max, step });
		const reflect = () =>
			(slide.value = number.value = String(+s[key].toFixed(3)));
		const read = (input: HTMLInputElement) => {
			if (!Number.isFinite(input.valueAsNumber)) return reflect();
			s[key] = Math.min(max, Math.max(min, input.valueAsNumber));
			reflect();
			draw();
		};
		slide.oninput = () => read(slide);
		number.onchange = () => read(number);
		sync.push(reflect);
	}
	const update = () => sync.forEach((fn) => fn());
	if (system) {
		const g = group("公転の見せ方");
		slider(g, "guide", "軌道間隔　実寸比 → 等間隔");
		slider(g, "displayScale", "天体の大きさ　実寸比 → 拡大", 1);
		slider(g, "lat", "見下ろす角度 °", 1);
		slider(g, "lon", "方位 °", 1);
		slider(g, "diameter", "拡大率", 0.01, [0.06, 6]);
		const f = group("明るさ");
		slider(f, "exposure", "直射光");
		slider(f, "fill", "夜側の補助光");
	} else {
		if (obs) {
			const g = group("受光時刻　UT");
			const t = document.createElement("div");
			t.className = "hint";
			t.id = "recordInfo";
			g.append(t);
			slider(g, "lightProgress", "光の位置　出発 → 到着");
			slider(g, "guide", "光の経路の濃さ");
			action(
				g,
				s.body === "earth"
					? {
							"0時": () => (s.minuteUT = 0),
							"6時": () => (s.minuteUT = 360),
							"12時": () => (s.minuteUT = 720),
							"18時": () => (s.minuteUT = 1080),
						}
					: {
							食の前: () => (s.minuteUT = 940),
							部分食: () => (s.minuteUT = 945),
							皆既食: () => (s.minuteUT = 950),
							木星の裏: () => (s.minuteUT = 1020),
						},
			);
		}
		if (s.event !== "none") {
			const g = group("本影と半影");
			const p = passage(s.event, 0),
				m = p.limbMinutes;
			action(g, {
				入る前: () => (s.minutes = -1.2 * m),
				中央: () => (s.minutes = 0),
				出る頃: () => (s.minutes = (m + (p.coreMinutes ?? m * 0.8)) / 2),
				出た後: () => (s.minutes = 1.2 * m),
			});
			slider(g, "shadow", "影の濃さ");
			slider(g, "guide", "説明図の線と文字");
			slider(g, "guideFill", "説明図の影の色");
			const contact = document.createElement("div");
			contact.className = "hint";
			contact.textContent =
				"中央から半影の端まで " +
				m.toFixed(2) +
				" 分" +
				(p.coreMinutes
					? "、皆既の端まで " + p.coreMinutes.toFixed(2) + " 分"
					: "");
			g.append(contact);
			slider(g, "displayScale", "図の中の衛星倍率", 1);
		}
		const v = group("視点", tab === "one");
		if (!obs) {
			if (s.body === "earth")
				action(
					v,
					Object.fromEntries(
						Object.entries(sites).map(([k, [x, y]]) => [
							k,
							() => {
								s.sunLon = wrap(x + s.sunLon - s.lon);
								s.sunLat = Math.min(90, Math.max(-90, y + s.sunLat - s.lat));
								s.lon = x;
								s.lat = y;
								s.north = 0;
								s.time = 0;
							},
						]),
					),
				);
			slider(v, "lon", "正面の経度 °", 0.1);
			slider(v, "lat", "緯度 °", 0.1);
			slider(v, "north", "北の傾き °", 0.1);
			slider(v, "fov", "縦画角 °　0 は平行投影", 1);
		}
		slider(v, "diameter", "直径 / 画面短辺", 0.001, [0.001, 6]);
		slider(v, "grid", "経緯線");
		if (s.body !== "sun") {
			const f = group("光と影", tab !== "eclipse");
			if (!obs) {
				action(f, {
					順光: () => {
						s.sunLon = s.lon;
						s.sunLat = s.lat;
						s.time = 0;
					},
					半分: () => {
						s.sunLon = s.lon > 0 ? s.lon - 90 : s.lon + 90;
						s.sunLat = 0;
						s.time = 0;
					},
					逆光: () => {
						s.sunLon = s.lon >= 0 ? s.lon - 180 : s.lon + 180;
						s.sunLat = -s.lat;
						s.time = 0;
					},
				});
				slider(f, "sunLon", "太陽直下の経度 °", 0.1);
				slider(f, "sunLat", "太陽直下の緯度 °", 0.1);
				slider(f, "soft", "昼夜の境界の幅", 0.001);
			}
			slider(f, "exposure", "直射光");
			slider(f, "fill", "夜側の補助光", 0.001);
			if (s.body === "saturn") {
				slider(f, "opacity", "環の濃さ");
				slider(f, "ringShade", "環と本体の影");
			}
		}
		const a = group(s.body === "sun" ? "光球と外縁" : "大気・雲・地表", true);
		if (s.body === "sun") slider(a, "exposure", "発光");
		slider(a, "air", "大気の濃さ");
		slider(a, "height", "光の層の厚さ", 0.001);
		if (s.body !== "sun") {
			if (s.body === "earth")
				action(a, {
					地形を確認: () => {
						s.clouds = 0;
						s.shine = 0;
						s.seaIce = 0;
						s.air = 0.25;
						s.lights = 0;
					},
					雲と大気: () => {
						const init = shot(s.body);
						s.clouds = init.clouds;
						s.air = init.air;
						s.shine = init.shine;
						s.seaIce = init.seaIce;
						s.cloudOpacity = init.cloudOpacity;
					},
				});
			slider(a, "clouds", "雲の量");
			slider(a, "cloudOpacity", "雲の濃さ");
			slider(a, "wind", "雲の流れ °/秒");
			slider(a, "cloudShadow", "雲の影");
			slider(a, "cloudHeight", "雲の高さ", 0.001);
			if (s.body === "earth") {
				slider(a, "seaIce", "海氷の量");
				slider(a, "shine", "海面の反射");
				slider(a, "lights", "夜の灯り（模式）");
			}
			const seed = document.createElement("label");
			seed.className = "line";
			seed.textContent = "模様の種";
			const number = document.createElement("input");
			number.type = "number";
			number.id = "seed";
			number.step = "1";
			seed.append(number);
			a.append(seed);
			number.onchange = () => {
				if (Number.isSafeInteger(number.valueAsNumber)) {
					s.seed = number.valueAsNumber;
					draw();
				}
				number.value = String(s.seed);
			};
			sync.push(() => (number.value = String(s.seed)));
			slider(a, "contrast", "コントラスト");
			slider(a, "relief", "模様の強さ");
		}
		if (!obs) {
			const r = group("自転と構図", false);
			slider(r, "spin", "自転速度 °/秒", 0.1);
			const t = document.createElement("label");
			t.innerHTML = `<input id="track" type="checkbox" ${s.track ? "checked" : ""}> 地点を追う`;
			r.append(t);
			const track = el<HTMLInputElement>("track");
			track.onchange = () => {
				s.track = track.checked;
				draw();
			};
			slider(r, "offsetX", "左右の位置");
			slider(r, "offsetY", "上下の位置");
		}
	}
	const timeline = el<HTMLInputElement>("timeline");
	if (s.event !== "none") {
		const t = Math.ceil(passage(s.event, 0).limbMinutes * 1.3);
		Object.assign(timeline, { min: -t, max: t, step: 0.01 });
	} else if (obs) {
		const rec = records[s.body as "earth" | "io"];
		Object.assign(timeline, { min: rec.from, max: rec.until, step: 1 });
	} else
		Object.assign(timeline, {
			min: 0,
			max: system
				? s.body === "sun"
					? 3652.56
					: s.body === "earth"
						? 27.3217
						: 16.689
				: 120,
			step: 0.001,
		});
	const key: "minutes" | "minuteUT" | "time" =
		s.event !== "none" ? "minutes" : obs ? "minuteUT" : "time";
	timeline.oninput = () => {
		s[key] = timeline.valueAsNumber;
		draw();
	};
	update();
	return { key, update };
}
