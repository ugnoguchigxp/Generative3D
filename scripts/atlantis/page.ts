/** The city on the rings of water to go about in, by boat and on foot: one page, that needs nothing but itself. */
import { WebGLRenderer } from "three";
import {
	atlantisValues,
	type AtlantisValues,
} from "../../src/algorithms/atlantis";
import { byBoat, onFoot } from "../../src/algorithms/atlantis/harbour";
import { EYES, SEATED } from "../../src/algorithms/atlantis/plan";
import { along, PACE, ROWED } from "../../src/algorithms/atlantis/walk";
import { understood } from "../../src/algorithms/values";
import type { V } from "../../src/algorithms/vector";
import type { Hour } from "../../src/play";
import { atlantisStage, type AtlantisStage } from "../../src/stages/atlantis";
import {
	type ViewName,
	viewNames,
	views,
} from "../../src/algorithms/atlantis/views";

type Kept = { seed: number; values: AtlantisValues };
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
	sea: {
		name: "海面の高さ",
		step: 0.1,
		told: (v: number) => (v ? `+${v.toFixed(1)} m` : "もとのまま"),
	},
	flow: {
		name: "水の量",
		step: 0.1,
		told: (v: number) => (v ? `${Math.round(v * 100)} %` : "止まっている"),
	},
	stadion: { name: "輪の大きさ", step: 0.5, told: (v: number) => `${v} m` },
	metal: {
		name: "金属",
		step: 0.05,
		told: (v: number) => (v ? `${Math.round(v * 100)} %` : "なし"),
	},
	green: {
		name: "草木",
		step: 0.1,
		told: (v: number) => `${Math.round(v * 100)} %`,
	},
} as const satisfies Record<
	keyof AtlantisValues,
	{ name: string; step: number; told: (v: number) => string }
>;
/** The two ways in: what is said of each, and how fast one goes. */
const ways = {
	boat: {
		name: "舟で入る",
		about: "海から外港、岸の下の水路を抜けて島の滝まで",
		line: byBoat,
		up: SEATED,
		pace: ROWED,
	},
	foot: {
		name: "神殿へ歩く",
		about: "船着き場から二つの橋を渡り、泉の庭へ",
		line: onFoot,
		up: EYES,
		pace: PACE,
	},
} as const;
type WayName = keyof typeof ways;
type Where = ViewName | WayName;
const isWay = (name: string): name is WayName => Object.hasOwn(ways, name);

const touch = matchMedia("(hover: none)").matches;
const renderer = new WebGLRenderer({
	canvas,
	powerPreference: "high-performance",
});
renderer.info.autoReset = false;
let kept: Kept = { seed: initial.seed, values: { ...initial.values } };
let stage: AtlantisStage;
let time: Time = "day";
let view: Where = "whole";
/** Where the eye is, and which way it looks: turned to the left from -z, and up. */
let eye: V = [0, 2, 0];
let [turn, lift] = [0, 0];
/** In the air one goes round a place, so far off it. */
let round: { about: V; off: number } | undefined;
/** The way that one follows, how far one is on it, and whether one looks about oneself there. */
let way: { line: V[]; gone: number; looks: boolean } | undefined;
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
	eye = [
		about[0] - x * off,
		Math.max(kept.values.sea + 18, about[1] - y * off),
		about[2] - z * off,
	];
};

/** The name of where one is, if one has gone there by oneself. */
function here(): string {
	const { lands, harbour, hill, shore, temple } = stage.city.plan;
	const [x, , z] = eye;
	const r = Math.hypot(x, z);
	if (r < lands.island.r1) {
		const top = hill.at(-1)!;
		return z > temple.z0 && Math.hypot(x, z - top.c) < top.r
			? "泉の庭"
			: "神殿の山";
	}
	if (r < lands.inner.r0) return "島への橋";
	if (r < lands.inner.r1) return "内の輪";
	if (r < lands.outer.r0) return "水道橋";
	if (r < lands.outer.r1) return "外の輪";
	if (r < harbour) return "外港";
	return r < shore + 2 ? "海の町" : "外海";
}
function tell() {
	const own = isWay(view) ? ways[view] : views[view];
	const [name, about] = moved && !round ? [here(), ""] : [own.name, own.about];
	if ($("name").textContent !== name) $("name").textContent = name;
	if ($("about").textContent !== about) $("about").textContent = about;
	const help = way
		? touch
			? "なぞって見回す　・　右下の矢印で進む・戻る"
			: view === "boat"
				? "ドラッグで見回す　・　↑↓で速く進む・戻る　・　Hで画面だけにする"
				: "ドラッグで見回す　・　矢印キーで、その場から自分で歩けます"
		: touch
			? round
				? "なぞって回る"
				: "なぞって見回す　・　右下の矢印で歩く"
			: round
				? "ドラッグで回る　・　ホイールで近づく　・　Hで画面だけにする"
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
function go(to: Where) {
	view = to;
	moved = false;
	round = undefined;
	way = undefined;
	stage.ride();
	if (isWay(to)) {
		way = { line: ways[to].line(stage.city.plan), gone: 0, looks: false };
		follow(0, 1);
	} else {
		const seen: { eye: V; to: V; round?: true } = views[to].seen(stage.city);
		({ eye } = seen);
		aim(seen.to);
		if (seen.round) {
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
/** Along the chosen way, so many seconds on; `by`: how much faster, less than 0 backwards. */
function follow(dt: number, by: number) {
	if (!way || !isWay(view)) return;
	const { up, pace } = ways[view];
	const { whole } = along(way.line, 0);
	way.gone = Math.max(0, Math.min(whole, way.gone + dt * pace * by));
	const [x, y, z] = along(way.line, way.gone).at;
	eye = [
		x,
		dt ? eye[1] + (y + up - eye[1]) * (1 - Math.exp(-9 * dt)) : y + up,
		z,
	];
	// One looks where one will be, and up where it goes up.
	const to = along(
		way.line,
		Math.min(whole, way.gone + (view === "boat" ? 11 : 7)),
	).at;
	const left = Math.hypot(to[0] - x, to[2] - z);
	if (view === "boat") {
		const next = along(way.line, Math.min(whole, way.gone + 2.4)).at;
		const last = along(way.line, Math.max(0, way.gone - 1.6)).at;
		const heading = Math.atan2(next[0] - last[0], next[2] - last[2]);
		// (Whoever looks sits in the stern.)
		stage.ride(
			[
				x + Math.sin(heading) * 0.95,
				kept.values.sea,
				z + Math.cos(heading) * 0.95,
			],
			heading,
		);
	}
	if (way.looks) return;
	const [wantTurn, wantLift] =
		left > 0.6
			? [
					Math.atan2(x - to[0], z - to[2]),
					Math.atan2(to[1] + up - eye[1], left) * 0.7 +
						(view === "boat" ? 0.09 : 0.05),
				]
			: [
					view === "boat"
						? turn
						: Math.atan2(x, z - stage.city.plan.temple.z0 + 4),
					view === "boat" ? 0.12 : 0.3,
				];
	const near = dt ? 1 - Math.exp(-1.6 * dt) : 1;
	turn +=
		Math.atan2(Math.sin(wantTurn - turn), Math.cos(wantTurn - turn)) * near;
	lift += (wantLift - lift) * near;
}
/** No place is the chosen one any more: one is where one is. */
function leave() {
	way = undefined;
	moved = true;
	pressed();
	tell();
}
function step(forward: number, side: number) {
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	const [dx, dz] = [-forward * s + side * c, -forward * c - side * s];
	if (round) {
		const most = 560 * stage.city.plan.k;
		const [x, y, z] = round.about;
		round.about = [
			Math.max(-most, Math.min(most, x + dx)),
			y,
			Math.max(-most, Math.min(most, z + dz)),
		];
		circle();
		return;
	}
	if (!moved) leave();
	const { going } = stage.city;
	const many = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
	let [x, y, z] = eye;
	const may = (u: number, v: number) => going.may(x, z, u, v, y);
	for (let k = 0; k < many; k++) {
		const [u, v] = [x + dx / many, z + dz / many];
		// (Along a wall one slides.)
		if (may(u, v)) [x, z] = [u, v];
		else if (may(u, z)) x = u;
		else if (may(x, v)) z = v;
		else break;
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
async function build() {
	const own = ++building;
	ready = false;
	$("wait").classList.remove("gone");
	// (Two pictures on, what is said there is seen.)
	await new Promise((done) =>
		requestAnimationFrame(() => requestAnimationFrame(done)),
	);
	if (own !== building) return;
	stage?.dispose();
	stage = atlantisStage(renderer, kept);
	fit();
	await stage.prepare(undefined, []);
	if (own !== building) return;
	ready = true;
	$("wait").classList.add("gone");
	show();
}
function show() {
	$<HTMLInputElement>("seed").value = String(kept.seed);
	for (const name of Object.keys(knobs) as (keyof AtlantisValues)[]) {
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
			values: understood(
				atlantisValues,
				next.values as Partial<AtlantisValues>,
			),
		};
	} catch {
		show();
		$("about").textContent = "読めない値です。元のままにしました";
		return;
	}
	await build();
	if (ready) go(view);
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
for (const name of [...viewNames, ...(Object.keys(ways) as WayName[])]) {
	const b = document.createElement("button");
	b.dataset.view = name;
	b.textContent = isWay(name) ? ways[name].name : views[name].short;
	b.onclick = () => ready && go(name);
	$(isWay(name) ? "ways" : "sights").append(b);
}
for (const [name, { name: told, step: by }] of Object.entries(knobs) as [
	keyof AtlantisValues,
	(typeof knobs)[keyof AtlantisValues],
][]) {
	const label = document.createElement("label");
	const said = document.createElement("output");
	said.id = `${name}-told`;
	label.append(told, said);
	const range = Object.assign(document.createElement("input"), {
		type: "range",
		id: name,
		min: String(atlantisValues[name].least),
		max: String(atlantisValues[name].most),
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
	a.download = `atlantis-${kept.seed}.json`;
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
	if (way) way.looks = true;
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
		if (!round)
			return view === "boat" && way
				? undefined
				: step(Math.sign(-e.deltaY) * 0.4, 0);
		round.off = Math.max(
			40,
			Math.min(1500, round.off * Math.exp(e.deltaY * 0.001)),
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
let last = 0;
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
	const gap = ms - last;
	last = ms;
	if (!ready) return;
	const dt = Math.min(0.08, gap / 1000);
	let [forward, side] = [0, 0];
	for (const key of keys) {
		const [f, s] = moves[key] ?? [0, 0];
		forward += f;
		side += s;
	}
	if (way && (view === "boat" || !(forward || side))) {
		// (A boat stays in its water: the keys but speed it up, or turn it back.)
		follow(dt, forward > 0 ? 3 : forward < 0 ? -2 : 1);
		tell();
	} else if (forward || side) {
		const pace =
			(dt * (round ? 60 : keys.has("shift") ? 8 : 3)) /
			Math.hypot(forward, side);
		step(forward * pace, side * pace);
		tell();
	}
	if (!round && !way) {
		// Over each step the eye goes up gently.
		const high = moved
			? stage.city.going.eyes(eye[0], eye[2], eye[1])
			: undefined;
		if (high !== undefined)
			eye = [
				eye[0],
				eye[1] + (high - eye[1]) * (1 - Math.exp(-12 * dt)),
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
go(isWay(asked) || Object.hasOwn(views, asked) ? (asked as Where) : "whole");
document.body.dataset.ready = "yes";
requestAnimationFrame(frame);
/** For checking: a picture of a place, or of so many metres along a way, at an hour and a second; and how long so many of them take, in ms. */
Object.assign(window, {
	atlantis: {
		picture(name: Where, hour: Time, second: number, metres = 0) {
			ready = false;
			time = hour;
			go(name);
			if (way) {
				way.gone = metres;
				follow(0, 1);
			}
			draw(second);
			return canvas.toDataURL("image/png");
		},
		measure(name: Where, hour: Time, many = 24) {
			const gl = renderer.getContext();
			const pixel = new Uint8Array(4);
			ready = false;
			time = hour;
			go(name);
			const all: number[] = [];
			for (let k = 0; k < many + 4; k++) {
				const start = performance.now();
				draw(k / 24);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
				if (k > 3) all.push(performance.now() - start);
			}
			ready = true;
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
		/** Goes on by itself again. */
		on: () => void (ready = true),
		at: () => ({ eye, turn, lift, view, moved, gone: way?.gone }),
		/** How many shapes the graphics card keeps: no more after another city than before it. */
		shapes: () => renderer.info.memory.geometries,
	},
});
