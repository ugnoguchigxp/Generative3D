import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	HemisphereLight,
	Mesh,
	PCFShadowMap,
	PerspectiveCamera,
	PointLight,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
	WebGLRenderer,
} from "three";
import {
	medina,
	medinaFloor,
	settled,
	stroll,
	valuesOf,
	viewNames,
	viewOf,
	type MedinaOptions,
	type StyleName,
	type ViewName,
} from "../../src/algorithms/medina";
import { daylight } from "../../src/parts/daylight/three";
import { createMedina, loadMedinaModels } from "../../src/parts/medina/three";
import type { Profile } from "../../src/algorithms/medina/district";
import { journey } from "./journey";
import { uneven } from "../../src/parts/medina/glsl";

const $ = (id: string) => document.getElementById(id)!;
const input = (id: string) => $(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const {
	seed: first,
	region,
	...initial
} = JSON.parse($("settings").textContent!) as {
	seed: number;
	region?: Profile;
} & MedinaOptions;
const sliders = [
	"wide",
	"deep",
	"street",
	"lane",
	"crooked",
	"low",
	"high",
	"crowns",
	"spans",
	"shade",
	"green",
] as const;
const EYE = 1.6;

/** What is asked for, to the last digit: a slider shows it only as near as its steps are. */
let values = settled(initial);
function show({ seed, ...options }: { seed: number } & MedinaOptions) {
	input("seed").value = String(seed);
	values = settled(options);
	input("style").value = values.style;
	const table = valuesOf(values.style);
	for (const name of sliders) {
		const it = input(name);
		it.min = String(table[name].least);
		it.max = String(table[name].most);
		it.value = String(values[name]);
	}
	told();
}
function told() {
	for (const name of sliders) {
		const unit = $(name).dataset.unit ?? "";
		const v = values[name];
		$(`${name}-is`).textContent =
			unit === "%" ? `${Math.round(v * 100)}%` : `${v}${unit}`;
	}
}
const renderer = new WebGLRenderer({ canvas });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new Scene();
const camera = new PerspectiveCamera(55, 1, 0.06, 1900);
camera.rotation.order = "YXZ";
const sky = new HemisphereLight();
const sun = new DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.035;
const [low, zenith, shafts, glow] = Array.from(
	{ length: 4 },
	() => new Color(),
) as [Color, Color, Color, Color];
/** Towards the sun, or by night the moon. */
const way = new Vector3();
const finish = daylight(renderer, {
	sun: way,
	shafts,
	reach: [22, 46],
	mirrored: false,
});
const dome = new Mesh(
	new SphereGeometry(1700, 32, 18),
	new ShaderMaterial({
		uniforms: {
			low: { value: low },
			zenith: { value: zenith },
			cloud: { value: 0 },
			sun: { value: way },
			glow: { value: glow },
		},
		side: BackSide,
		depthWrite: false,
		vertexShader:
			"varying vec3 way;void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
		fragmentShader: `${uneven}
uniform vec3 low, zenith, sun, glow; uniform float cloud; varying vec3 way;
void main() {
	vec3 r = normalize(way);
	vec3 air = mix(low, zenith, pow(smoothstep(-0.02, 0.8, r.y), 0.62));
	vec2 p = r.xz / (max(r.y, 0.0) + 0.16);
	float w = noise2(p * 1.3 + noise2(p * 2.1) * 1.4) * 0.6 + noise2(p * 4.7) * 0.28 + noise2(p * 11.0) * 0.12;
	air = mix(air, mix(air, vec3(dot(low, vec3(0.333))) * 1.12, 0.7), smoothstep(0.5, 0.86, w) * smoothstep(0.03, 0.3, r.y) * cloud);
	float near = max(dot(r, sun), 0.0);
	air += glow * (0.3 * pow(near, 7.0) + 0.55 * pow(near, 60.0) + 14.0 * smoothstep(0.99985, 0.99992, near));
	gl_FragColor = vec4(air, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
	}),
);
scene.add(sky, sun, sun.target, dome);
/** By night the lanterns nearest to the eye light what is about them. */
const lamps = Array.from(
	{ length: 7 },
	() => new PointLight(0xffb066, 9, 15, 1.7),
);
type Hour = {
	sun: number;
	at: readonly [number, number, number];
	light: number;
	above: number;
	below: number;
	fill: number;
	low: number;
	high: number;
	cloud: number;
	fog: number;
	/** Light that hangs in the dusty air, where one looks towards the sun. */
	shafts: number;
	/** The sky about the sun. */
	glow: number;
	night: number;
};
const hours: Record<string, Hour> = {
	day: {
		sun: 0xffe2b8,
		at: [-0.82, 0.6, 0.22],
		light: 6.1,
		above: 0xd0def2,
		below: 0xf2d4b4,
		fill: 2,
		low: 0xdfdacb,
		high: 0x4a7cb0,
		cloud: 0.5,
		fog: 0.0014,
		shafts: 0xffd9a0,
		glow: 0xffd8a0,
		night: 0,
	},
	dusk: {
		sun: 0xffb981,
		at: [-0.86, 0.3, 0.42],
		light: 2.9,
		above: 0xc6cfe6,
		below: 0xd0b39c,
		fill: 1.35,
		low: 0xf0c9a0,
		high: 0x6d83ad,
		cloud: 0.7,
		fog: 0.0018,
		shafts: 0xffb070,
		glow: 0xffa060,
		night: 0.3,
	},
	night: {
		sun: 0x9fb4dd,
		at: [0.5, 0.72, 0.52],
		light: 0.8,
		above: 0x62749a,
		below: 0x4e453d,
		fill: 1.1,
		low: 0x33425c,
		high: 0x111a2e,
		cloud: 0.25,
		fog: 0.001,
		shafts: 0,
		glow: 0x10151f,
		night: 1,
	},
};

const began = performance.now();
let plan = medina(initial, first);
const planned = performance.now();
const models = await loadMedinaModels();
const loaded = performance.now();
const town = await createMedina(plan, models);
const raisedAt = performance.now();
scene.add(town.group);
let dirty = true;
const roaming = journey(
	camera,
	scene,
	() => plan,
	(enabled) => {
		town.group.visible = !enabled;
		view = "lane";
		walks = true;
		document.querySelector("details")!.open = innerWidth > 650;
		if (!enabled) {
			lit();
			count();
			select("overview");
		}
	},
	lit,
	(shadow) => {
		dirty = true;
		if (shadow) {
			sun.target.position.copy(camera.position);
			sun.position.copy(way).multiplyScalar(260).add(sun.target.position);
			renderer.shadowMap.needsUpdate = true;
		}
	},
);
function lit() {
	const it = hours[input("time").value] ?? hours.day!;
	way.set(...it.at).normalize();
	shafts.set(it.shafts);
	glow.set(it.glow);
	const reach = roaming.active
		? 56
		: Math.hypot(plan.values.wide, plan.values.deep) / 2 + 26;
	if (!roaming.active) sun.target.position.set(0, 0, 0);
	sun.position.copy(way).multiplyScalar(260).add(sun.target.position);
	Object.assign(sun.shadow.camera, {
		left: -reach,
		right: reach,
		top: reach,
		bottom: -reach,
		near: 60,
		far: 460,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.color.set(it.sun);
	sun.intensity = it.light;
	sky.color.set(it.above);
	sky.groundColor.set(it.below);
	sky.intensity = it.fill;
	low.set(it.low);
	zenith.set(it.high);
	(dome.material as ShaderMaterial).uniforms.cloud!.value = it.cloud;
	scene.fog = new FogExp2(it.low, roaming.active ? 0.0074 : it.fog);
	roaming.place?.night(it.night);
	town.night(it.night);
	// (In the daytime they are not in the scene at all: nothing is reckoned for them.)
	if (it.night > 0.5) scene.add(...lamps);
	else scene.remove(...lamps);
	renderer.shadowMap.needsUpdate = true;
	dirty = true;
}
function resize() {
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	camera.updateProjectionMatrix();
	dirty = true;
}

const names: Record<ViewName, string> = {
	overview: "全景",
	roofs: "屋根の上",
	square: "広場",
	corner: "角の家",
	market: "市場通り",
	lane: "路地",
	front: "戸口",
	bird: "鳥瞰",
};
type Shown = ViewName | "walk";
let view: Shown = "overview";
let walks = false;
let route: ReturnType<typeof stroll> = [];
let gone = 0;
function look(
	eye: readonly [number, number, number],
	to: readonly [number, number, number],
) {
	camera.position.set(...eye);
	camera.up.set(0, 1, 0);
	const [x, y, z] = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]];
	camera.rotation.set(Math.atan2(y, Math.hypot(x, z)), Math.atan2(-x, -z), 0);
}
function select(name: Shown) {
	view = name;
	for (const it of document.querySelectorAll<HTMLElement>("nav button"))
		it.setAttribute("aria-pressed", String(it.dataset.view === name));
	if (name === "walk") {
		route = stroll(plan);
		gone = 0;
		walks = true;
		camera.near = 0.06;
		camera.updateProjectionMatrix();
		walk(0);
	} else {
		const it = viewOf(plan, name);
		({ walks } = it);
		// From high up floors that lie close over one another are told apart only so.
		camera.near = walks ? 0.06 : 0.5;
		camera.updateProjectionMatrix();
		look(it.eye, it.to);
	}
	dirty = true;
}
for (const name of [...viewNames, "walk"] as Shown[]) {
	const it = document.createElement("button");
	it.textContent = name === "walk" ? "散歩" : names[name];
	it.dataset.view = name;
	it.onclick = () => select(name);
	document.querySelector("nav")!.append(it);
}
function walk(seconds: number) {
	gone += seconds * 1.7;
	const on = (far: number) => {
		for (let i = 1; i < route.length; i++) {
			const [[x, z], [u, w]] = [route[i - 1]!, route[i]!];
			const long = Math.hypot(u - x, w - z);
			if (far <= long)
				return [
					x + ((u - x) * far) / long,
					z + ((w - z) * far) / long,
				] as const;
			far -= long;
		}
		return route.at(-1)!;
	};
	const [x, z] = on(gone);
	const [u, w] = on(gone + 2.6);
	camera.position.set(x, EYE, z);
	if (Math.hypot(u - x, w - z) < 0.4) {
		view = "lane";
		return;
	}
	const turn = Math.atan2(x - u, z - w);
	const off = Math.atan2(
		Math.sin(turn - camera.rotation.y),
		Math.cos(turn - camera.rotation.y),
	);
	camera.rotation.set(
		0.07,
		seconds ? camera.rotation.y + off * (1 - Math.exp(-3 * seconds)) : turn,
		0,
	);
	dirty = true;
}
function count() {
	const near = plan.plots.filter((it) => it.near && it.use === "house");
	$("status").textContent =
		`種 ${plan.seed}　·　${near.length} 軒　·　袋小路と路地を散歩できます`;
}
function change() {
	const seed = +input("seed").value;
	try {
		if (!input("seed").value) throw new RangeError();
		plan = medina(values, seed);
	} catch {
		$("status").textContent = "種は整数で、低い家は高い家より低くしてください";
		return;
	}
	town.update(plan);
	lit();
	count();
	select(view);
}
document.querySelector("fieldset")!.onchange = (e) => {
	if (e.target === input("time")) lit();
	else if (roaming.active) {
		if (e.target === input("seed")) void roaming.reseed();
	} else if (e.target === input("style")) {
		const style = input("style").value as StyleName;
		show({ seed: +input("seed").value, style });
		change();
	} else change();
};
document.querySelector("fieldset")!.oninput = ({ target }) => {
	for (const name of sliders)
		if (target === input(name))
			values = { ...values, [name]: +input(name).value };
	told();
};
$("next").onclick = () => {
	if (roaming.active) return void roaming.next();
	input("seed").value = String(+input("seed").value + 1);
	change();
};
$("reset").onclick = () => {
	show({ seed: first, style: input("style").value as StyleName });
	change();
};
$("save").onclick = () => {
	const it = document.createElement("a");
	const data = roaming.data;
	it.download = data
		? "medina-walk-" + data.world.profile + "-" + data.world.seed + ".json"
		: `medina-${plan.values.style}-${plan.seed}.json`;
	it.href = URL.createObjectURL(
		new Blob(
			[JSON.stringify(data ?? { seed: plan.seed, ...plan.values }, null, "\t")],
			{ type: "application/json" },
		),
	);
	it.click();
	setTimeout(() => URL.revokeObjectURL(it.href), 500);
};
$("load").onclick = () => input("file").click();
input("file").onchange = async () => {
	const file = input("file").files?.[0];
	input("file").value = "";
	if (!file) return;
	try {
		const data = JSON.parse(await file.text());
		if (data?.version !== undefined) {
			try {
				await roaming.load(data);
			} catch (e) {
				$("status").textContent =
					e instanceof RangeError
						? e.message
						: "連続散歩の保存データを確認してください";
			}
			return;
		}
		const { seed, ...options } = data;
		if (!Number.isSafeInteger(seed)) throw new RangeError();
		medina(options, seed);
		if (roaming.active) roaming.leave();
		show({ seed, ...options });
		change();
	} catch {
		$("status").textContent = "この画面で保存した町を選んでください";
	}
};
const quiet = () => {
	$("quiet").textContent = document.body.classList.toggle("bare")
		? "操作を表示"
		: "画面のみ";
};
$("quiet").onclick = quiet;

const keys = new Set<string>();
let held = false;
canvas.onpointerdown = (e) => {
	canvas.setPointerCapture(e.pointerId);
	held = true;
	if (roaming.active) roaming.manual();
	if (view === "walk") view = "lane";
	if (document.activeElement instanceof HTMLElement)
		document.activeElement.blur();
};
canvas.onlostpointercapture = () => {
	held = false;
};
canvas.onpointermove = (e) => {
	if (!held) return;
	camera.rotation.y += e.movementX * 0.0035;
	camera.rotation.x = Math.max(
		-1.55,
		Math.min(1.5, camera.rotation.x + e.movementY * 0.0035),
	);
	if (roaming.active) roaming.look();
	dirty = true;
};
function move(ahead: number, side: number) {
	const [c, s] = [Math.cos(camera.rotation.y), Math.sin(camera.rotation.y)];
	const [dx, dz] = [-ahead * s + side * c, -ahead * c - side * s];
	const p = camera.position;
	if (roaming.active) {
		roaming.move(dx, dz);
		return;
	}
	if (!walks) {
		p.x = Math.max(-180, Math.min(180, p.x + dx));
		p.z = Math.max(-180, Math.min(180, p.z + dz));
		p.y = Math.max(9, Math.min(170, p.y + ahead * Math.sin(camera.rotation.x)));
	} else {
		const many = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
		for (let i = 0; i < many; i++)
			for (const [x, z] of [
				[dx / many, 0],
				[0, dz / many],
			] as const)
				if (medinaFloor(plan, p.x + x, p.z + z) !== undefined) {
					p.x += x;
					p.z += z;
				}
	}
	dirty = true;
}
canvas.onwheel = (e) => {
	e.preventDefault();
	move(-e.deltaY * (walks ? 0.004 : 0.03), 0);
};
const moves = [
	"w",
	"a",
	"s",
	"d",
	"arrowup",
	"arrowdown",
	"arrowleft",
	"arrowright",
];
window.onkeydown = (e) => {
	if (
		e.target instanceof HTMLInputElement ||
		e.target instanceof HTMLSelectElement
	)
		return;
	const key = e.key.toLowerCase();
	if (
		key === "h" ||
		(key === "escape" && document.body.classList.contains("bare"))
	)
		quiet();
	if (!moves.includes(key)) return;
	e.preventDefault();
	keys.add(key);
	if (roaming.active) roaming.manual();
	if (view === "walk") view = "lane";
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
window.onblur = () => keys.clear();
window.onresize = resize;

function draw() {
	if (lamps[0]!.parent) {
		const { x, y, z } = camera.position;
		const off = ([a, b, c]: (typeof town.lamps)[number]) =>
			Math.hypot(a - x, b - y, c - z);
		// One light does for all the lanterns of a shop: the next is a few steps on.
		const near: (typeof town.lamps)[number][] = [];
		for (const it of (roaming.place?.lamps ?? town.lamps).toSorted(
			(a, b) => off(a) - off(b),
		)) {
			if (near.length === lamps.length) break;
			if (near.every(([a, , c]) => Math.hypot(a - it[0], c - it[2]) > 3.4))
				near.push(it);
		}
		for (const [i, it] of lamps.entries())
			it.position.set(...(near[i] ?? [0, -50, 0]));
	}
	dome.position.copy(camera.position);
	dirty = false;
	return finish.render(scene, camera);
}
let last = performance.now();
function frame(now: number) {
	const seconds = Math.min(0.08, (now - last) / 1000);
	last = now;
	if (roaming.active) roaming.frame(seconds);
	else if (view === "walk") walk(seconds);
	if (keys.size) {
		const on = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
		const pace = seconds * (walks ? 3 : 18);
		move(
			pace * (on("w", "arrowup") - on("s", "arrowdown")),
			pace * (on("d", "arrowright") - on("a", "arrowleft")),
		);
	}
	if (dirty) draw();
	requestAnimationFrame(frame);
}
show({ seed: first, ...initial });
resize();
lit();
count();
select("overview");
draw();
// On a small screen the town is seen first.
document.querySelector("details")!.open = innerWidth > 650;
if (region) await roaming.start(region, BigInt(plan.seed), true);
document.querySelector("fieldset")!.disabled = false;
requestAnimationFrame(frame);
/** For ../medina/compare.ts and the browser's test: puts the eye anywhere, and says when it is drawn. */
Object.assign(window, {
	town: {
		roaming,
		draw,
		get resources() {
			return { ...renderer.info.memory };
		},
		look(
			eye: [number, number, number],
			to: [number, number, number],
			angle = 55,
		) {
			view = "lane";
			camera.fov = angle;
			camera.near = 0.06;
			camera.updateProjectionMatrix();
			look(eye, to);
			draw();
		},
		view: (name: ViewName) => viewOf(plan, name),
		get plan() {
			return plan;
		},
		measure() {
			const gl = renderer.getContext();
			const wait = () =>
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
			const spent = {
				plan: planned - began,
				models: loaded - planned,
				town: raisedAt - loaded,
			};
			const drawn: Record<
				string,
				{ ms: number; triangles: number; calls: number }
			> = {};
			for (const name of viewNames) {
				select(name);
				draw();
				wait();
				const at = performance.now();
				let of = { triangles: 0, calls: 0 };
				for (let i = 0; i < 12; i++) {
					camera.rotation.y += 0.002;
					of = draw();
				}
				wait();
				drawn[name] = { ms: (performance.now() - at) / 12, ...of };
			}
			return { spent, drawn };
		},
	},
});
