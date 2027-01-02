import {
	Color,
	DirectionalLight,
	HemisphereLight,
	PointLight,
	Scene,
	FogExp2,
	PerspectiveCamera,
	PCFShadowMap,
	WebGLRenderer,
	Vector3,
} from "three";
import {
	venice,
	veniceFloor,
	afloat,
	controls,
	streetPoint,
	course,
	type Values,
	type Venice,
} from "../../src/algorithms/venice";
import {
	createVenice,
	loadVeniceModels,
	veniceSky,
} from "../../src/parts/venice/three";
import { daylight } from "../../src/parts/daylight/three";
import type { P } from "../../src/algorithms/house/pieces";

import { canals } from "../../src/places/venice/scene";
import {
	scenery,
	stageValues,
	kinds,
	type Itinerary,
	type Setting,
} from "../../src/algorithms/venice/sections";
import { viewsAlong, walkIn } from "./walk";
type Display = "classic" | "stage" | "walk";
type Pin = Itinerary["fixed"];
const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const start = JSON.parse(el("settings").textContent!) as {
	seed: number;
	values: Values;
	mode: Display;
	block: number;
	layout?: Setting;
};
const scene = new Scene(),
	camera = new PerspectiveCamera(58, 1, 0.055, 740);
const renderer = new WebGLRenderer({ canvas });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const sun = new DirectionalLight(),
	ambient = new HemisphereLight(),
	fog = new FogExp2(0xe3d8bf, 0.008);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
	left: -52,
	right: 52,
	top: 52,
	bottom: -52,
	near: 0.4,
	far: 230,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.00016;
sun.shadow.normalBias = 0.029;
const lamps = Array.from(
	{ length: 5 },
	() => new PointLight(0xffae59, 0, 6, 1.73),
);
const direction = new Vector3(),
	shafts = new Color(),
	light = daylight(renderer, { sun: direction, shafts, mirrored: false });
const { sky, low, high, glow } = veniceSky(direction);
scene.add(sky, sun, sun.target, ambient, ...lamps);
scene.fog = fog;
type Shot = [
	string,
	number,
	number,
	number,
	number,
	number,
	("boat" | "bird")?,
];
function views(t: Venice): Shot[] {
	const { r, alley, shop, well, gap } = t;
	return [
		["舟から", -0.28, 27.6, 0.3, 5, 3.76, "boat"],
		["橋上", 0.26, -0.84, -1.93, -14, 4.79],
		[
			"路地",
			alley + t.values.lane / 2,
			10,
			alley + t.values.lane / 2,
			-4,
			3.11,
		],
		["軒下", -r - 10.84, 0, r + 5, -0.36, 3.36],
		["広場", r + 3.18, 3.3, r + 24, -9.68, 9.8],
		["果物店", shop + 1.32, 2.81, shop + 4.83, 7, 2.57],
		["ガラス店", shop + 10.57, 4.26, shop + 11.19, 7, 2.48],
		["井戸", well[0] - 2.58, well[1] + 1.91, well[0], well[1], 1.77],
		["大運河", -12, gap - 22, 1, gap, 6.85, "boat"],
		["俯瞰", 9, 82, 0, 11, 0, "bird"],
		[
			"船着き",
			-r - 0.361,
			t.pier - t.values.lane * 0.205,
			r - 1.94,
			21.8,
			1.05,
		],
		["橋の下", 0, 1.39, -0.28, -10, 1.38, "boat"],
		t.values.quay
			? ["岸道沿い", r + t.values.quay / 2, 25, r - 0.48, 1, 4.8]
			: ["水門", 0.52, -4.25, -r, -9.25, 3.34, "boat"],
	];
}
const keys = new Set<string>();
let plan = venice(start.values, start.seed);
let display: Display = "classic",
	pin: Pin;
let walk: ReturnType<typeof walkIn> | undefined;
let spot = 0,
	dist = -1,
	last = 0,
	drag: { x: number; y: number } | undefined;
let mode: "boat" | "bird" | "foot" = "foot";
let time = "day";
const p = camera.position;
camera.rotation.order = "YXZ";
function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	camera.updateProjectionMatrix();
}

function mark() {
	for (const id of ["walk", "sail"]) {
		const active = dist >= 0 && (id === "sail") === (mode === "boat");
		el(id).setAttribute("aria-pressed", String(active));
		el(id).textContent = active
			? "止める"
			: id === "walk"
				? "散歩"
				: "舟で巡る";
	}
	for (const [j, b] of [...el("views").children].entries())
		b.setAttribute("aria-pressed", String(spot === j && dist < 0));
}
function shadow() {
	sun.target.position.set(
		Math.round(p.x / 22) * 22,
		0,
		mode === "bird" ? 11 : Math.round(p.z / 22) * 22,
	);
	sun.position.copy(direction).multiplyScalar(115).add(sun.target.position);
	renderer.shadowMap.needsUpdate = true;
}
function choose(i: number) {
	dist = -1;
	spot = i;
	if (walk) {
		mode = i === 4 ? "bird" : "foot";
		walk.view(i);
		walk.keep();
		shadow();
		mark();
		return;
	}
	camera.fov = 58;
	camera.updateProjectionMatrix();
	const [, x, z, tx, tz, ty, m] = views(plan)[i]!;
	mode = m ?? "foot";
	const [u, v] = streetPoint(plan, x, z);
	const height =
		m === "boat"
			? plan.values.tide + 1.22
			: m === "bird"
				? 79 / Math.max(0.49, Math.min(1, camera.aspect))
				: veniceFloor(plan, u, v)! + 1.6;
	if (!Number.isFinite(height)) throw Error("視点が道を外れました");
	p.set(u, height, v);
	const [a, c] = streetPoint(plan, tx, tz);
	camera.lookAt(a, ty, c);
	shadow();
	mark();
}
async function open() {
	resize();
	const stock = await loadVeniceModels();
	const markets = Array.from(
		{ length: 4 },
		() => new PointLight(0xffcb8a, 5, 3.85, 1.54),
	);
	scene.add(...markets);
	let town: ReturnType<typeof createVenice> | ReturnType<typeof canals>;
	const selector = el("layout") as HTMLSelectElement;
	selector.add(new Option("自動", ""));
	for (const k of kinds) selector.add(new Option(scenery[k], k));
	const choice = el("mode") as HTMLSelectElement;
	function current() {
		const t = walk?.block;
		el("place").textContent = t
			? "種 " + plan.seed + "　" + scenery[t.kind]
			: "種 " + plan.seed + "　" + plan.lots.length + "棟";
		if (!t) return;
		input("block").value = String(t.number);
		selector.value = pin?.number === t.number ? pin.kind : "";
		canvas.dataset.block = String(t.number);
		canvas.dataset.layout = t.kind;
		const shops = t.lots.filter((a) => a.use === "fruit" || a.use === "glass");
		for (const [i, l] of markets.entries()) {
			const shop = shops[Math.floor(i / 2)];
			// Hiding the lights changes the shader program for every facade at the crossing.
			l.intensity = shop ? 5 : 0;
			if (shop)
				l.position.set(
					shop.x0 - 0.13,
					3.26,
					(shop.z0 + shop.z1) / 2 + 0.36 - (i % 2) * 2.09,
				);
		}
	}
	function startWalking(where: "begin" | "resume" | "end") {
		if (!walk) return;
		choice.value = display = "walk";
		walk.start(where);
		walk.keep();
		current();
		mode = "foot";
		spot = -1;
		dist = 0;
		shadow();
		mark();
	}
	function hour(h: string) {
		time = h;
		const night = h === "night",
			dusk = h === "dusk";
		const share = night ? 1 : dusk ? 0.54 : 0;
		town.night(share);
		direction
			.set(
				dusk ? -0.79 : -0.52,
				night ? 0.74 : dusk ? 0.42 : 1.06,
				dusk ? 0.38 : 0.79,
			)
			.normalize();
		sun.color.set(night ? 0xacceff : dusk ? 0xffa259 : 0xffdfb1);
		sun.intensity = night ? 0.64 : dusk ? 4.52 : 4.18;
		ambient.color.set(night ? 0x829ed4 : dusk ? 0xa6b7e3 : 0xb8d7f9);
		ambient.groundColor.set(night ? 0x675d72 : dusk ? 0xe29463 : 0xedd1b8);
		ambient.intensity = night ? 0.73 : dusk ? 1.48 : 1.81;
		low.set(night ? 0x586783 : dusk ? 0xffbf84 : 0xf2e4cd);
		high.set(night ? 0x101c3c : dusk ? 0x837c9e : 0x5285b4);
		glow.set(night ? 0x6580a1 : dusk ? 0xff7844 : 0xffe1ad);
		fog.color.copy(low);
		shafts.copy(glow);
		for (const lamp of lamps) lamp.intensity = night ? 12 : dusk ? 6 : 1.48;
		for (const b of document.querySelectorAll<HTMLButtonElement>(
			"[data-light]",
		))
			b.setAttribute("aria-pressed", String(h === b.dataset.light));
		shadow();
	}
	function show() {
		el("hint").textContent = "";
		choice.value = display;
		input("seed").value = String(plan.seed);
		el("blocks").hidden = !walk;
		el("border").hidden = !walk;
		el("sail").hidden = !!walk;
		el("transfer").hidden = true;
		current();
		for (const b of document.querySelectorAll<HTMLButtonElement>(
			"[data-district]",
		))
			b.setAttribute(
				"aria-pressed",
				String(plan.values.district === b.dataset.district),
			);
		el("views").replaceChildren(
			...(walk ? viewsAlong : views(plan).map((v) => v[0])).map((name, i) => {
				const b = document.createElement("button");
				b.textContent = name;
				b.onclick = () => {
					if (walk) choice.value = display = "stage";
					choose(i);
				};
				return b;
			}),
		);
		el("ranges").replaceChildren();
		for (const key of Object.keys(controls) as (keyof typeof controls)[]) {
			if (walk && key === "grand") continue;
			const [min, max, label] = controls[key],
				tag = document.createElement("label"),
				slider = document.createElement("input");
			slider.id = key;
			tag.htmlFor = key;
			slider.type = "range";
			slider.min = String(min);
			slider.max = String(max);
			slider.step = key === "mansions" || key === "tide" ? ".01" : ".05";
			slider.value = String(plan.values[key]);
			const value = () =>
				key === "quay" && +slider.value < 1.5
					? +slider.value < 0.75
						? 0
						: 1.5
					: +slider.value;
			slider.oninput = () => {
				tag.textContent =
					label +
					"　" +
					(key === "mansions"
						? Math.round(value() * 100) + " %"
						: value() + " m");
			};
			slider.dispatchEvent(new Event("input"));
			slider.onchange = () =>
				change(
					{ ...plan.values, [key]: value() },
					plan.seed,
					Math.max(0, spot),
				);
			el("ranges").append(tag, slider);
		}
		if (!walk) {
			for (const l of markets) l.intensity = 5;
			markets.forEach((l, i) =>
				l.position.set(
					plan.shop + 3.14 + Math.floor(i / 2) * 7 + (i % 2) * 2.09,
					3.26,
					6.87,
				),
			);
		}
		town.props.visible = input("props").checked;
		hour(time);
	}
	function change(
		values: Partial<Values>,
		seed: number,
		i?: number,
		nextMode = display,
		block = walk?.block.number ?? 0,
		fixed = pin,
	) {
		const next = venice(values, seed);
		const route = { seed, values: next.values, fixed };
		const canalsHere =
			nextMode === "classic"
				? undefined
				: canals(route, stock, light.reflection);
		const nextWalk = canalsHere && walkIn(canalsHere, route, block, camera);
		if (town) {
			town.group.removeFromParent();
			town.dispose();
		}
		town = canalsHere ?? createVenice(next, stock, light.reflection);
		walk = nextWalk;
		plan = next;
		display = nextMode;
		pin = fixed;
		scene.add(town.group);
		show();
		if (display === "walk") startWalking("begin");
		else
			choose(
				walk
					? Math.min(i ?? 0, 4)
					: (i ??
							(plan.values.district === "grand"
								? 8
								: plan.values.district === "quay"
									? 12
									: 0)),
			);
	}
	choice.onchange = () => {
		const next = choice.value as Display;
		if (walk && next !== "classic") {
			display = next;
			if (next === "walk") startWalking("resume");
			else choose(0);
		} else change(plan.values, plan.seed, undefined, next);
	};
	function jump(n: number) {
		if (Number.isSafeInteger(n) && Math.abs(n) < Number.MAX_SAFE_INTEGER - 4)
			change(plan.values, plan.seed, undefined, display, n);
		else current();
	}
	input("block").onchange = () => jump(input("block").valueAsNumber);
	el("previous").onclick = () => jump(walk!.block.number - 1);
	el("following").onclick = () => jump(walk!.block.number + 1);
	selector.onchange = () => {
		pin = selector.value
			? { number: walk!.block.number, kind: selector.value as Setting }
			: undefined;
		change(plan.values, plan.seed, 0, "stage");
	};
	input("seed").onchange = () => {
		const n = input("seed").valueAsNumber;
		if (Number.isSafeInteger(n)) change(plan.values, n, Math.max(0, spot));
		else input("seed").value = String(plan.seed);
	};
	el("border").onclick = () => startWalking("end");
	for (const b of document.querySelectorAll<HTMLButtonElement>(
		"[data-district]",
	))
		b.onclick = () =>
			change({ district: b.dataset.district as Values["district"] }, plan.seed);
	for (const b of document.querySelectorAll<HTMLButtonElement>("[data-light]"))
		b.onclick = () => hour(b.dataset.light!);
	el("next").onclick = () =>
		change(plan.values, plan.seed + 1, Math.max(0, spot));
	el("reset").onclick = () => {
		input("props").checked = true;
		time = "day";
		restart();
	};
	input("props").onchange = () => {
		town.props.visible = input("props").checked;
		renderer.shadowMap.needsUpdate = true;
	};
	el("save").onclick = () => {
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob(
				[
					JSON.stringify(
						walk
							? {
									seed: plan.seed,
									values: plan.values,
									mode: display,
									block: walk.block.number,
									fixed: pin,
									layout: walk.block.kind,
									stage: { like: "venice", values: stageValues(walk.block) },
								}
							: plan,
						null,
						2,
					),
				],
				{ type: "application/json" },
			),
		);
		a.download = plan.values.district + "-" + plan.seed + ".json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	};
	el("load").onclick = () => input("file").click();
	input("file").onchange = async () => {
		const file = input("file").files?.[0];
		if (!file) return;
		try {
			const data = JSON.parse(await file.text());
			if (!Number.isSafeInteger(data.seed)) throw Error("種がありません");
			if (!data.values?.district) throw Error("地区がありません");
			const next =
				data.mode === "walk" || data.mode === "stage" ? data.mode : "classic";
			const block = data.block ?? 0;
			if (
				!Number.isSafeInteger(block) ||
				Math.abs(block) > Number.MAX_SAFE_INTEGER - 5
			)
				throw Error("区画番号を確認してください");
			const fixed =
				"section" in data && data.layout
					? { number: block, kind: data.layout }
					: data.fixed;
			if (
				fixed &&
				(!Number.isSafeInteger(fixed.number) || !kinds.includes(fixed.kind))
			)
				throw Error("構成を確認してください");
			pin = fixed;
			change(data.values, data.seed, undefined, next, block);
		} catch (e) {
			el("hint").textContent = "読込エラー　" + String(e);
		}
		input("file").value = "";
	};
	const stop = () => {
		if (dist >= 0) {
			dist = -1;
			spot = -1;
			mark();
		}
	};

	for (const id of ["walk", "sail"]) {
		el(id).onclick = () => {
			const next = id === "sail" ? "boat" : "foot";
			if (dist >= 0 && mode === next) return stop();
			if (walk) return startWalking("resume");
			mode = next;
			dist = 0;
			spot = -1;
			mark();
		};
	}
	const transfer = el("transfer");
	transfer.onclick = () => {
		if (mode === "boat") {
			choose(10);
			return;
		}
		dist = -1;
		spot = -1;
		mode = "boat";
		const [x, z] = streetPoint(plan, 0, plan.pier);
		p.set(x, plan.values.tide + 1.22, z);
		camera.lookAt(0, 2.69, 0);
		mark();
		shadow();
	};
	function allowed(x: number, z: number) {
		return mode === "boat"
			? afloat(plan, x, z)
			: veniceFloor(plan, x, z) !== undefined;
	}
	function move(forward: number, right: number) {
		stop();
		const yaw = camera.rotation.y;
		if (mode === "bird") {
			p.y = Math.min(105, Math.max(13, p.y - forward * 6));
			p.x += right;
		} else {
			const steps = Math.max(1, Math.ceil(Math.hypot(forward, right) / 0.07));
			for (let j = 0; j < steps; j++) {
				const x =
					p.x + (right * Math.cos(yaw) - forward * Math.sin(yaw)) / steps;
				const z =
					p.z - (forward * Math.cos(yaw) + right * Math.sin(yaw)) / steps;
				if (walk) {
					walk.move(x - p.x, z - p.z);
					continue;
				}
				if (allowed(x, p.z)) p.x = x;
				if (allowed(p.x, z)) p.z = z;
			}
			if (!walk && mode === "foot") p.y = veniceFloor(plan, p.x, p.z)! + 1.6;
		}
	}
	const hide = () => {
		el("ui").hidden = !el("ui").hidden;
	};
	el("hide").onclick = hide;
	canvas.ondblclick = hide;
	window.onkeydown = (e) => {
		if (e.code === "KeyH" && !e.repeat) hide();
		if (e.target instanceof HTMLInputElement && e.code.startsWith("Arrow"))
			return;
		if (/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) {
			e.preventDefault();
			keys.add(e.code);
		}
	};
	window.onkeyup = (e) => keys.delete(e.code);
	window.onblur = () => keys.clear();
	canvas.onpointerdown = (e) => {
		stop();
		canvas.setPointerCapture(e.pointerId);
		drag = { x: e.clientX, y: e.clientY };
	};
	canvas.onlostpointercapture = () => {
		drag = undefined;
	};
	canvas.onpointermove = (e) => {
		if (!drag) return;
		camera.rotation.y -= (e.clientX - drag.x) * 0.005;
		camera.rotation.x = Math.min(
			1.48,
			Math.max(-1.54, camera.rotation.x - (e.clientY - drag.y) * 0.005),
		);
		drag = { x: e.clientX, y: e.clientY };
	};
	canvas.onwheel = (e) => move(-Math.sign(e.deltaY) * 0.39, 0);
	window.onresize = resize;
	const on = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
	function tick(ms: number) {
		const seconds = Math.min(0.075, (ms - last) * 0.001);
		last = ms;
		if (keys.size)
			move(
				(on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown")) * seconds * 2.6,
				(on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft")) * seconds * 2.6,
			);

		if (walk) {
			if (dist >= 0) walk.step(seconds);
			if (walk.keep()) {
				current();
				shadow();
			}
			canvas.dataset.kept = String(walk.count());
		} else if ("boat" in town) {
			town.boat.visible = dist >= 0 && mode === "boat";
			if (dist >= 0) {
				const boat = mode === "boat",
					route = boat ? plan.sail : plan.walk;
				const a = along(route, dist),
					b = along(route, dist + (boat ? 5 : 1.78));
				const y = boat
					? plan.values.tide + 1.22
					: veniceFloor(plan, ...a.at)! + 1.6;
				const eye =
					dist === 0 ? y : p.y + (y - p.y) * (1 - Math.exp(-seconds * 13));
				p.set(a.at[0], eye, a.at[1]);
				const before = camera.quaternion.clone();
				if (!a.done) {
					const floor = boat ? 0 : veniceFloor(plan, ...b.at)! + 1.6 - eye;
					const heading = course(plan, p.z);
					if (boat) {
						town.boat.position.set(p.x, plan.values.tide, p.z);
						town.boat.rotation.y = heading;
					}
					camera.lookAt(
						boat ? p.x - 5 * Math.sin(heading) : b.at[0],
						eye + (boat ? 0.36 : 0.42 * floor - 0.03),
						boat ? p.z - 5 * Math.cos(heading) : b.at[1],
					);
					if (dist > 0) camera.quaternion.slerp(before, Math.exp(-seconds * 5));
				}
				dist += seconds * (boat ? 2.68 : 1.58);
				if (a.done) stop();
			}
		}
		if (
			mode !== "bird" &&
			Math.hypot(p.x - sun.target.position.x, p.z - sun.target.position.z) > 23
		)
			shadow();
		town.lights.sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p));
		lamps.forEach((l, i) => l.position.copy(town.lights[i]!));
		if (!walk) {
			const [landing] = streetPoint(plan, -plan.r, plan.pier);
			const boardable =
				dist < 0 &&
				Math.abs(p.z - plan.pier) < plan.values.lane * 0.5 &&
				((mode === "foot" && Math.abs(p.x - landing) < 2.52) ||
					(mode === "boat" && p.x - landing < plan.r + 0.95));
			if (transfer.hidden === boardable) transfer.hidden = !boardable;
			if (boardable) transfer.textContent = mode === "foot" ? "乗る" : "降りる";
		}
		sky.position.copy(p);
		fog.density = mode === "bird" ? 0.003 : walk ? 0.017 : 0.0087;
		town.clock.value = ms * 0.001;
		light.render(scene, camera, town.water);
		if (walk) {
			const { geometries, textures } = renderer.info.memory;
			const resources = geometries + "/" + textures;
			if (canvas.dataset.resources !== resources)
				canvas.dataset.resources = resources;
		}
		requestAnimationFrame(tick);
	}
	window.addEventListener("pagehide", (e) => {
		if (e.persisted) return;
		town.dispose();
		for (const levels of Object.values(stock))
			for (const g of Object.values(levels)) g.dispose();
		light.dispose();
		sky.geometry.dispose();
		sky.material.dispose();
		sun.shadow.dispose();
		renderer.dispose();
	});
	function restart() {
		pin = start.layout
			? { number: start.block, kind: start.layout }
			: undefined;
		change(start.values, start.seed, undefined, start.mode, start.block);
	}
	restart();
	tick(performance.now());
}
function along(route: P[], distance: number) {
	for (let i = 1; i < route.length; i++) {
		const a = route[i - 1]!,
			b = route[i]!,
			dx = b[0] - a[0],
			dz = b[1] - a[1],
			length = Math.hypot(dx, dz);
		if (distance < length)
			return {
				at: [
					a[0] + (dx * distance) / length,
					a[1] + (dz * distance) / length,
				] as P,
				done: false,
			};
		distance -= length;
	}
	return { at: route.at(-1)!, done: true };
}

open().catch((e) => {
	el("hint").textContent = String(e);
	throw e;
});
