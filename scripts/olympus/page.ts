/** The city of the gods to walk about in: one page, that needs nothing but itself. */
import { WebGLRenderer } from "three";
import {
	olympusValues,
	type OlympusValues,
} from "../../src/algorithms/olympus";
import { type HouseName, houseNames } from "../../src/algorithms/olympus/plan";
import {
	EYES,
	onWay,
	PACE,
	procession,
} from "../../src/algorithms/olympus/walk";
import { understood } from "../../src/algorithms/values";
import type { V } from "../../src/algorithms/vector";
import type { Hour } from "../../src/play";
import { olympusStage } from "../../src/stages/olympus";
import {
	type ViewName,
	viewNames,
	views,
} from "../../src/algorithms/olympus/views";

type Kept = { seed: number; values: OlympusValues };
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as T;
const canvas = document.querySelector("canvas")!;
const initial = JSON.parse($("settings").textContent!) as Kept;
const hours = {
	morning: "朝",
	day: "昼",
	evening: "夕",
	night: "夜",
} as const satisfies Partial<Record<Hour["time"], string>>;
type Time = keyof typeof hours;
const knobs = {
	cloud: { name: "雲の高さ", step: 1, told: (v: number) => `${v} m` },
	stair: { name: "大階段の幅", step: 0.5, told: (v: number) => `${v} m` },
	gilding: {
		name: "金と青銅",
		step: 0.05,
		told: (v: number) => `${Math.round(v * 100)} %`,
	},
	green: {
		name: "草木",
		step: 0.1,
		told: (v: number) => `${Math.round(v * 100)} %`,
	},
	ruin: {
		name: "崩れ",
		step: 0.05,
		told: (v: number) => (v ? `${Math.round(v * 100)} %` : "なし"),
	},
} as const satisfies Record<
	keyof OlympusValues,
	{ name: string; step: number; told: (v: number) => string }
>;

const touch = matchMedia("(hover: none)").matches;
const renderer = new WebGLRenderer({
	canvas,
	powerPreference: "high-performance",
});
renderer.info.autoReset = false;
let kept: Kept = { seed: initial.seed, values: { ...initial.values } };
let stage: ReturnType<typeof olympusStage>;
let time: Time = "day";
let view: ViewName | "walk" = "whole";
/** Where the eye is, and which way it looks: turned to the left from -z, and up. */
let eye: V = [0, 2, 0];
let [turn, lift] = [0, 0];
/** In the air one goes round a place, so far off it. */
let round: { about: V; off: number } | undefined;
let gone = 0;
/** Whether one has gone off from where the chosen view begins. */
let moved = false;
let ready = false;

const aim = (to: V) => {
	const [x, y, z] = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]];
	turn = Math.atan2(-x, -z);
	lift = Math.atan2(y, Math.hypot(x, z));
};
const ahead = (): V => [
	-Math.sin(turn) * Math.cos(lift),
	Math.sin(lift),
	-Math.cos(turn) * Math.cos(lift),
];
const circle = () => {
	if (!round) return;
	const [x, y, z] = ahead();
	const { about, off } = round;
	// (Never under the clouds: from there nothing is seen.)
	eye = [
		about[0] - x * off,
		Math.max(kept.values.cloud + 8, about[1] - y * off),
		about[2] - z * off,
	];
};

const names: Record<string, string> = {
	square: "広場",
	terrace: "テラス",
	landing: "大階段の上",
	gate: "雲の門",
	clouds: "雲の中",
	"palace stair": "宮殿の階段",
	"upper stair": "上の大階段",
	"lower stair": "下の大階段",
	"cloud stair": "雲の中の階段",
};
/** Something that is to be read before what is said of the place. */
let notice = { text: "", until: 0 };
function say(text: string) {
	notice = { text, until: performance.now() + 5000 };
	$("about").textContent = text;
	setTimeout(() => ready && tell(), 5100);
}
/** The name of the place, and what is to be said of it. */
function tell() {
	const shown =
		view === "walk" || (!round && moved)
			? stage.city.plan.nearest(eye[0], eye[2]).tract.name
			: undefined;
	const house = houseNames.find((name) => name === shown);
	const own = house
		? views[house]
		: view !== "walk" && !shown
			? views[view]
			: undefined;
	const name =
		!own || own === views.whole
			? shown
				? (names[shown] ?? "橋の道")
				: "オリュンポス"
			: own.name;
	const place = own
		? own.about
		: shown === "square" || shown === "gate" || shown === "terrace"
			? views[shown].about
			: "";
	const about = performance.now() < notice.until ? notice.text : place;
	if ($("name").textContent !== name) $("name").textContent = name;
	if ($("about").textContent !== about) $("about").textContent = about;
	const help = touch
		? round
			? "なぞって回る"
			: view === "walk"
				? "なぞるか矢印を押すと、その場から自分で歩けます"
				: "なぞって見回す　・　右下の矢印で歩く"
		: round
			? "ドラッグで回る　・　ホイールで近づく　・　Hで画面だけにする"
			: view === "walk"
				? "ドラッグか矢印キーで、その場から自分で歩けます"
				: "ドラッグで見回す　・　矢印キーか WASD で歩く　・　Shift で速く　・　Hで画面だけにする";
	if ($("help").textContent !== help) $("help").textContent = help;
}
function pressed() {
	for (const b of document.querySelectorAll<HTMLButtonElement>(
		"#places button",
	))
		b.setAttribute("aria-pressed", String(!moved && b.dataset.view === view));
	for (const b of document.querySelectorAll<HTMLButtonElement>("#hours button"))
		b.setAttribute("aria-pressed", String(b.dataset.time === time));
}
function go(to: ViewName | "walk") {
	view = to;
	moved = false;
	notice.until = 0;
	gone = 0;
	round = undefined;
	if (to === "walk") follow(0);
	else {
		const seen = views[to].seen(stage.city);
		({ eye } = seen);
		aim(seen.to);
		if ("round" in seen && seen.round) {
			// (On an upright screen the whole of it is seen from farther off.)
			const off =
				Math.hypot(...seen.to.map((v, i) => v - eye[i]!)) *
				Math.max(1, 1.25 / Math.sqrt(innerWidth / innerHeight) - 0.05);
			round = { about: seen.to, off };
			circle();
		}
	}
	pressed();
	tell();
}
/** Along the way from the clouds to the throne, so many seconds on. */
function follow(dt: number) {
	const city = stage.city;
	const { whole } = onWay(procession, 0);
	gone = Math.min(whole, gone + dt * PACE);
	const [x, z] = onWay(procession, gone).at;
	const y = city.floorAt(x, z)! + EYES;
	eye = [x, dt ? eye[1] + (y - eye[1]) * (1 - Math.exp(-9 * dt)) : y, z];
	// One looks where one will be, and up where it goes up.
	const [u, v] = onWay(procession, Math.min(whole, gone + 7)).at;
	const left = Math.hypot(u - x, v - z);
	const [wantTurn, wantLift] =
		left > 0.5
			? [
					Math.atan2(x - u, z - v),
					Math.atan2((city.floorAt(u, v) ?? y - EYES) + EYES - y, left) * 0.7 +
						0.05,
				]
			: [turn, 0.2];
	const by = dt ? 1 - Math.exp(-1.7 * dt) : 1;
	turn += Math.atan2(Math.sin(wantTurn - turn), Math.cos(wantTurn - turn)) * by;
	lift += (wantLift - lift) * by;
	if (gone >= whole && left < 0.5 && Math.abs(lift - 0.2) < 0.01) freely();
}
/** From here on one goes by oneself. */
function freely() {
	if (view !== "walk") return;
	// (Where one begins anew if one cannot stay.)
	view = "square";
	leave();
}
/** No place is the chosen one any more: one is where one is. */
function leave() {
	moved = true;
	pressed();
	tell();
}
function step(forward: number, side: number) {
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	const [dx, dz] = [-forward * s + side * c, -forward * c - side * s];
	if (round) {
		const [x, y, z] = round.about;
		round.about = [
			Math.max(-130, Math.min(130, x + dx)),
			y,
			Math.max(-150, Math.min(170, z + dz)),
		];
		circle();
		return;
	}
	freely();
	if (!moved) leave();
	const { city } = stage;
	const many = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
	let [x, y, z] = eye;
	let floor = city.floorAt(x, z);
	const may = (u: number, v: number) => {
		const on = city.floorAt(u, v);
		return (
			on !== undefined &&
			city.free(u, v) &&
			(floor === undefined || Math.abs(on - floor) < 0.45)
		);
	};
	for (let k = 0; k < many; k++) {
		const [u, v] = [x + dx / many, z + dz / many];
		// (Along a wall one slides.)
		if (may(u, v)) [x, z] = [u, v];
		else if (may(u, z)) x = u;
		else if (may(x, v)) z = v;
		else break;
		floor = city.floorAt(x, z);
	}
	eye = [x, y, z];
}

/** At most as many pixels as a Full HD picture has; fewer if that is still too much for it. */
let fine = 1;
function fit() {
	const most = Math.sqrt((1920 * 1080) / (innerWidth * innerHeight));
	stage.resize(
		innerWidth,
		innerHeight,
		Math.min(devicePixelRatio, most) * fine,
	);
}
let building = 0;
/** The last that could be built. */
let last: Kept | undefined;
async function build(): Promise<void> {
	const own = ++building;
	ready = false;
	$("wait").classList.remove("gone");
	// (Two pictures on, what is said there is seen.)
	await new Promise((done) =>
		requestAnimationFrame(() => requestAnimationFrame(done)),
	);
	if (own !== building) return;
	try {
		stage?.dispose();
		stage = olympusStage(renderer, kept);
		fit();
		await stage.prepare(undefined, []);
	} catch (error) {
		console.error(error);
		if (own !== building) return;
		if (!last || last === kept) {
			$("wait").textContent = "都を建てられませんでした。開き直してください";
			return;
		}
		kept = last;
		await build();
		say("その都は建てられません。元に戻しました");
		return;
	}
	if (own !== building) return;
	last = kept;
	ready = true;
	$("wait").classList.add("gone");
	show();
}
function show() {
	$<HTMLInputElement>("seed").value = String(kept.seed);
	for (const name of Object.keys(knobs) as (keyof OlympusValues)[]) {
		$<HTMLInputElement>(name).value = String(kept.values[name]);
		$(`${name}-told`).textContent = knobs[name].told(kept.values[name]);
	}
}
/** Another city; what cannot be understood changes nothing. */
async function take(next: { seed: unknown; values: Record<string, unknown> }) {
	const seed = Number(next.seed);
	try {
		if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError();
		kept = {
			seed,
			values: understood(olympusValues, next.values as Partial<OlympusValues>),
		};
	} catch {
		show();
		say("読めない値です。元のままにしました");
		return;
	}
	await build();
	if (!ready) return;
	// One stays where one is, unless something stands there now.
	if (round) circle();
	else if (view !== "walk" && !stage.city.free(eye[0], eye[2])) go(view);
	tell();
}

for (const [time_, name] of Object.entries(hours)) {
	const b = document.createElement("button");
	b.textContent = name;
	b.dataset.time = time_;
	b.onclick = () => {
		time = time_ as Time;
		pressed();
	};
	$("hours").append(b);
}
const isHouse = (name: ViewName): name is HouseName & ViewName =>
	(houseNames as readonly string[]).includes(name);
for (const name of [...viewNames, "walk"] as const) {
	const b = document.createElement("button");
	b.dataset.view = name;
	if (name === "walk") b.id = "walk";
	b.textContent = name === "walk" ? "宮殿へ歩く" : views[name].short;
	b.onclick = () => ready && go(name);
	$(name !== "walk" && isHouse(name) ? "houses" : "sights").append(b);
}
for (const [name, { name: told, step: by }] of Object.entries(knobs) as [
	keyof OlympusValues,
	(typeof knobs)[keyof OlympusValues],
][]) {
	const label = document.createElement("label");
	const said = document.createElement("output");
	said.id = `${name}-told`;
	label.append(told, said);
	const range = Object.assign(document.createElement("input"), {
		type: "range",
		id: name,
		min: String(olympusValues[name].least),
		max: String(olympusValues[name].most),
		step: String(by),
	});
	range.setAttribute("aria-label", told);
	range.oninput = () =>
		(said.textContent = knobs[name].told(Number(range.value)));
	range.onchange = () =>
		take({
			seed: kept.seed,
			values: { ...kept.values, [name]: Number(range.value) },
		});
	$("values").append(label, range);
}
$<HTMLInputElement>("seed").onchange = (e) =>
	take({
		seed: (e.target as HTMLInputElement).value || NaN,
		values: kept.values,
	});
$("reset").onclick = () => take(initial);
$("save").onclick = () => {
	const a = document.createElement("a");
	a.download = `olympus-${kept.seed}.json`;
	a.href = URL.createObjectURL(
		new Blob([JSON.stringify(kept, null, "\t")], { type: "application/json" }),
	);
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 500);
};
const file = $<HTMLInputElement>("file");
$("load").onclick = () => file.click();
file.onchange = async () => {
	const [own] = file.files ?? [];
	if (!own) return;
	const text = await own.text();
	file.value = "";
	let read: unknown;
	try {
		read = JSON.parse(text);
	} catch {}
	const it = read as Partial<Kept> | undefined;
	await take({ seed: it?.seed ?? NaN, values: it?.values ?? {} });
};

const quiet = () => document.body.classList.toggle("quiet");
const keys = new Set<string>();
let drag = false;
canvas.onpointerdown = (e) => {
	canvas.setPointerCapture(e.pointerId);
	drag = true;
	if (document.body.classList.contains("quiet") && e.pointerType === "touch")
		quiet();
	(document.activeElement as HTMLElement | null)?.blur();
};
canvas.onlostpointercapture = () => (drag = false);
canvas.onpointermove = (e) => {
	if (!drag || !ready) return;
	freely();
	turn += (round ? -1 : 1) * e.movementX * 0.0042;
	lift = Math.max(
		round ? -1.5 : -1.3,
		Math.min(
			round ? -0.02 : 1.35,
			lift + (round ? -1 : 1) * e.movementY * 0.0042,
		),
	);
	circle();
};
canvas.addEventListener(
	"wheel",
	(e) => {
		e.preventDefault();
		if (!ready) return;
		if (!round) return step(Math.sign(-e.deltaY) * 0.4, 0);
		round.off = Math.max(
			26,
			Math.min(420, round.off * Math.exp(e.deltaY * 0.001)),
		);
		circle();
	},
	{ passive: false },
);
const moves: Record<string, readonly [number, number]> = {
	arrowup: [1, 0],
	w: [1, 0],
	arrowdown: [-1, 0],
	s: [-1, 0],
	arrowright: [0, 1],
	d: [0, 1],
	arrowleft: [0, -1],
	a: [0, -1],
};
window.addEventListener("keydown", (e) => {
	if (
		e.target instanceof HTMLInputElement ||
		e.metaKey ||
		e.ctrlKey ||
		e.altKey
	)
		return;
	const key = e.key.toLowerCase();
	if (
		key === "h" ||
		(key === "escape" && document.body.classList.contains("quiet"))
	)
		quiet();
	if (!(key in moves)) {
		if (key === "shift") keys.add(key);
		return;
	}
	e.preventDefault();
	keys.add(key);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
for (const [id, key] of [
	["back", "s"],
	["go", "w"],
] as const) {
	$(id).onpointerdown = (e) => {
		$(id).setPointerCapture(e.pointerId);
		keys.add(key);
	};
	$(id).onlostpointercapture = () => keys.delete(key);
}
window.addEventListener("resize", () => stage && fit());

/** How long the last pictures took, in ms. */
let took: number[] = [];
let before = 0;
function draw(second: number) {
	const [x, y, z] = ahead();
	renderer.info.reset();
	stage.draw(
		{
			eye,
			to: [eye[0] + x, eye[1] + y, eye[2] + z],
			fov: innerWidth < innerHeight ? 68 : 57,
		},
		second,
		{ time, weather: "clear" },
	);
}
function frame(ms: number) {
	requestAnimationFrame(frame);
	const gap = ms - before;
	before = ms;
	if (!ready) return;
	const dt = Math.min(0.08, gap / 1000);
	if (view === "walk") {
		follow(dt);
		tell();
	}
	let [forward, side] = [0, 0];
	for (const key of keys) {
		const [f, s] = moves[key] ?? [0, 0];
		forward += f;
		side += s;
	}
	if (forward || side) {
		const pace =
			(dt * (round ? 40 : keys.has("shift") ? 8 : 3)) /
			Math.hypot(forward, side);
		step(forward * pace, side * pace);
		tell();
	}
	if (!round && view !== "walk") {
		// Over each step the eye goes up gently.
		const floor = stage.city.floorAt(eye[0], eye[2]);
		if (floor !== undefined)
			eye = [
				eye[0],
				eye[1] + (floor + EYES - eye[1]) * (1 - Math.exp(-12 * dt)),
				eye[2],
			];
	}
	draw(ms / 1000);
	if (document.hidden || gap > 500) return;
	took.push(gap);
	if (took.length < 90) return;
	// Under twenty-four pictures a second there are fewer pixels to them.
	const middle = took.sort((a, b) => a - b)[45]!;
	took = [];
	if (middle > 1000 / 24 && fine > 0.55) {
		fine *= 0.85;
		fit();
	}
}

show();
await build();
const asked = location.hash.slice(1);
go(asked === "walk" || asked in views ? (asked as ViewName | "walk") : "whole");
document.body.dataset.ready = "yes";
requestAnimationFrame(frame);
/** For measuring: so many pictures from a place, each waited for, in ms. */
Object.assign(window, {
	olympusMeasure(name: ViewName, hour: Time, many = 30) {
		const gl = renderer.getContext();
		const pixel = new Uint8Array(4);
		time = hour;
		go(name);
		const all: number[] = [];
		for (let k = 0; k < many + 4; k++) {
			const start = performance.now();
			draw(k / 24);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
			if (k > 3) all.push(performance.now() - start);
		}
		all.sort((a, b) => a - b);
		return {
			middle: all[all.length >> 1]!,
			slow: all[Math.floor(all.length * 0.95)]!,
			calls: renderer.info.render.calls,
			triangles: renderer.info.render.triangles,
			width: canvas.width,
			height: canvas.height,
		};
	},
});
