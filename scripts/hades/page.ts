/** The town of Hades to walk about in: one page, that needs nothing but itself. */
import { WebGLRenderer } from "three";
import { hadesValues, type HadesValues } from "../../src/algorithms/hades";
import { EYES, onWay, PACE, procession } from "../../src/algorithms/hades/walk";
import { understood } from "../../src/algorithms/values";
import type { V } from "../../src/algorithms/vector";
import { hadesStage, type HadesStage } from "../../src/stages/hades";
import {
	placeAt,
	type ViewName,
	viewNames,
	views,
} from "../../src/algorithms/hades/views";

type Kept = { seed: number; values: HadesValues };
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as T;
const canvas = document.querySelector("canvas")!;
const initial = JSON.parse($("settings").textContent!) as Kept;
const knobs = {
	lamps: { name: "灯り", step: 0.05 },
	fire: { name: "火の川", step: 0.05 },
	mist: { name: "霧", step: 0.1 },
	green: { name: "木と花", step: 0.1 },
	souls: { name: "漂う光", step: 0.05 },
} as const satisfies Record<keyof HadesValues, { name: string; step: number }>;
const told = (v: number) => `${Math.round(v * 100)} %`;

const touch = matchMedia("(hover: none)").matches;
const renderer = new WebGLRenderer({
	canvas,
	powerPreference: "high-performance",
});
renderer.info.autoReset = false;
let kept: Kept = { seed: initial.seed, values: { ...initial.values } };
let stage: HadesStage;
let view: ViewName | "walk" = "over";
/** Where the eye is, and which way it looks: turned to the left from -z, and up. */
let eye: V = [0, 2, 0];
let [turn, lift, fov] = [0, 0, 58];
/** Where nobody can stand one floats, and goes whichever way one looks. */
let floating = true;
let gone = 0;
/** Whether one has gone off from where the chosen view begins. */
let moved = false;
let ready = false;

const ahead = (): V => [
	-Math.sin(turn) * Math.cos(lift),
	Math.sin(lift),
	-Math.cos(turn) * Math.cos(lift),
];
const say = (id: string, words: string) => {
	if ($(id).textContent !== words) $(id).textContent = words;
};
/** The name of the place, and what is to be said of it. */
function tell() {
	const here =
		view === "walk" || (moved && !floating) ? placeAt(eye[0], eye[2]) : view;
	say("name", here === "over" ? "ハデスの街" : views[here].name);
	say("about", views[here].about);
	const goes = floating ? "進む" : "歩く";
	if (view === "walk")
		say(
			"help",
			touch
				? "なぞるか矢印を押すと、その場から自分で歩けます"
				: "ドラッグか矢印キーで、その場から自分で歩けます",
		);
	else
		say(
			"help",
			touch
				? `なぞって見回す　・　右下の矢印で${goes}`
				: `ドラッグで見回す　・　矢印キーか WASD で${goes}　・　Shift で速く　・　Hで画面だけにする`,
		);
}
function pressed() {
	for (const b of document.querySelectorAll<HTMLButtonElement>(
		"#places button",
	))
		b.setAttribute("aria-pressed", String(!moved && b.dataset.view === view));
}
function go(to: ViewName | "walk") {
	view = to;
	moved = false;
	gone = 0;
	if (to === "walk") {
		floating = false;
		fov = 60;
		follow(0);
	} else {
		const own = views[to];
		const { seen } = own;
		({ eye, fov } = seen);
		floating = "air" in own;
		const [x, y, z] = seen.to.map((v, k) => v - eye[k]!) as [
			number,
			number,
			number,
		];
		turn = Math.atan2(-x, -z);
		lift = Math.atan2(y, Math.hypot(x, z));
	}
	pressed();
	tell();
}
/** Along the way from the boat to the terrace, so many seconds on. There one turns round, and sees all of it. */
function follow(dt: number) {
	const { groundAt } = stage.town;
	const { whole } = onWay(procession, 0);
	gone = Math.min(whole, gone + dt * PACE);
	const [x, z] = onWay(procession, gone).at;
	const y = groundAt(x, z) + EYES;
	eye = [x, dt ? eye[1] + (y - eye[1]) * (1 - Math.exp(-9 * dt)) : y, z];
	// One looks where one will be, and up where it goes up.
	const [u, v] = onWay(procession, Math.min(whole, gone + 7)).at;
	const [wantTurn, wantLift] =
		whole - gone < 1.5
			? [Math.PI, -0.13]
			: [
					Math.atan2(x - u, z - v),
					Math.atan2(groundAt(u, v) + EYES - y, Math.hypot(u - x, v - z)) *
						0.7 +
						0.05,
				];
	const by = dt ? 1 - Math.exp(-1.7 * dt) : 1;
	const off = Math.atan2(Math.sin(wantTurn - turn), Math.cos(wantTurn - turn));
	turn += off * by;
	lift += (wantLift - lift) * by;
	if (gone >= whole && Math.abs(off) < 0.01 && Math.abs(lift - wantLift) < 0.01)
		freely();
}
/** No place is the chosen one any more: one is where one is. */
function leave() {
	moved = true;
	pressed();
	tell();
}
/** From here on one goes by oneself. */
function freely() {
	if (view !== "walk") return;
	view = "terrace";
	leave();
}
function step(forward: number, side: number) {
	freely();
	if (!moved) leave();
	const { groundAt, free, airAt } = stage.town;
	const [s, c] = [Math.sin(turn), Math.cos(turn)];
	if (floating) {
		const [x, y, z] = ahead();
		const to: V = [
			eye[0] + forward * x + side * c,
			eye[1] + forward * y,
			eye[2] + forward * z - side * s,
		];
		// (Not into the rock, nor under the water.)
		if (airAt(...to)) eye = to;
		return;
	}
	const [dx, dz] = [-forward * s + side * c, -forward * c - side * s];
	const many = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
	let [x, y, z] = eye;
	let ground = groundAt(x, z);
	const may = (u: number, v: number) =>
		Math.abs(groundAt(u, v) - ground) < 0.45 && free(u, v);
	for (let k = 0; k < many; k++) {
		const [u, v] = [x + dx / many, z + dz / many];
		// (Along a wall one slides.)
		if (may(u, v)) [x, z] = [u, v];
		else if (may(u, z)) x = u;
		else if (may(x, v)) z = v;
		else break;
		ground = groundAt(x, z);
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
	stage = hadesStage(renderer, kept);
	fit();
	await stage.prepare();
	if (own !== building) return;
	ready = true;
	$("wait").classList.add("gone");
	show();
}
function show() {
	$<HTMLInputElement>("seed").value = String(kept.seed);
	for (const name of Object.keys(knobs) as (keyof HadesValues)[]) {
		$<HTMLInputElement>(name).value = String(kept.values[name]);
		$(`${name}-told`).textContent = told(kept.values[name]);
	}
}
/** Another town; what cannot be understood changes nothing. */
async function take(next: { seed: unknown; values: Record<string, unknown> }) {
	const seed = Number(next.seed);
	try {
		if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError();
		kept = {
			seed,
			values: understood(hadesValues, next.values as Partial<HadesValues>),
		};
	} catch {
		show();
		$("about").textContent = "読めない値です。元のままにしました";
		return;
	}
	await build();
	if (view !== "walk" && !moved) go(view);
}

for (const name of [...viewNames, "walk"] as const) {
	const b = document.createElement("button");
	b.dataset.view = name;
	if (name === "walk") b.id = "walk";
	b.textContent = name === "walk" ? "街へ上る" : views[name].name;
	b.onclick = () => ready && go(name);
	$("sights").append(b);
}
for (const [name, { name: called, step: by }] of Object.entries(knobs) as [
	keyof HadesValues,
	(typeof knobs)[keyof HadesValues],
][]) {
	const label = document.createElement("label");
	const said = document.createElement("output");
	said.id = `${name}-told`;
	label.append(called, said);
	const range = Object.assign(document.createElement("input"), {
		type: "range",
		id: name,
		min: String(hadesValues[name].least),
		max: String(hadesValues[name].most),
		step: String(by),
	});
	range.setAttribute("aria-label", called);
	range.oninput = () => (said.textContent = told(Number(range.value)));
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
	a.download = `hades-${kept.seed}.json`;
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
	turn += e.movementX * 0.0042;
	lift = Math.max(-1.3, Math.min(1.35, lift + e.movementY * 0.0042));
};
canvas.addEventListener(
	"wheel",
	(e) => {
		e.preventDefault();
		if (ready) step(Math.sign(-e.deltaY) * (floating ? 2.5 : 0.4), 0);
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
			fov: innerWidth < innerHeight ? fov + 10 : fov,
		},
		second,
	);
}
function frame(ms: number) {
	requestAnimationFrame(frame);
	const gap = ms - last;
	last = ms;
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
			(dt * (floating ? 9 : 3) * (keys.has("shift") ? 2.7 : 1)) /
			Math.hypot(forward, side);
		step(forward * pace, side * pace);
		tell();
	}
	if (!floating && moved) {
		// Over each step the eye goes up gently.
		const want = stage.town.groundAt(eye[0], eye[2]) + EYES;
		eye = [eye[0], eye[1] + (want - eye[1]) * (1 - Math.exp(-12 * dt)), eye[2]];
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
go(
	asked === "walk" || Object.hasOwn(views, asked)
		? (asked as ViewName | "walk")
		: "over",
);
document.body.dataset.ready = "yes";
requestAnimationFrame(frame);
/** For measuring: so many pictures from a place, each waited for, in ms. */
Object.assign(window, {
	hadesMeasure(name: ViewName, many = 30) {
		const gl = renderer.getContext();
		const pixel = new Uint8Array(4);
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
