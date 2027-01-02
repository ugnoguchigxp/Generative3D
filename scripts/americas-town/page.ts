import {
	DirectionalLight,
	HemisphereLight,
	Scene,
	FogExp2,
	PerspectiveCamera,
	PCFShadowMap,
	WebGLRenderer,
	Vector3,
} from "three";
import {
	americasTown,
	americasFloor,
	controls,
	type Site,
	type Options,
	type Town,
} from "../../src/algorithms/americas-town";
import { createAmericasTown } from "../../src/parts/americas-town/three";
import { daylight } from "../../src/places/edo/light";
import { edoSky } from "../../src/places/edo/scene";
import { sunDirection } from "../../src/places/edo/finish";
import type { P } from "../../src/algorithms/house/pieces";

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const start = JSON.parse(el("settings").textContent!) as {
	seed: number;
	values: Options;
};
const scene = new Scene(),
	camera = new PerspectiveCamera(58, 1, 0.055, 740);
const renderer = new WebGLRenderer({ canvas });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const sun = new DirectionalLight(0xffdfb0, 4.25);
sun.target.position.set(0, 0, 27);
sun.position.copy(sunDirection).multiplyScalar(1.74).add(sun.target.position);
sun.position.y = 72;
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
	left: -42,
	right: 42,
	bottom: -42,
	top: 42,
	near: 0.4,
	far: 180,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.021;
sun.shadow.bias = -0.00013;
sun.shadow.radius = 1.6;
const sky = edoSky(480),
	fog = new FogExp2(0xe2dcc8, 0.011);
scene.add(sun, sun.target, new HemisphereLight(0xc4dafa, 0xe3c09d, 1.72), sky);
// Keep the horizon level when lifting the afternoon sun above the lane.
sky.material.fragmentShader = sky.material.fragmentShader.replace(
	"vec3(" + sunDirection.toArray().join(",") + ")",
	"vec3(" +
		sun.position.clone().sub(sun.target.position).toArray().join(",") +
		")",
);
scene.fog = fog;
const light = daylight(renderer);
const places = {
	ceren: "ホヤ・デ・セレン",
	mexica: "メキシコ盆地",
	ollantaytambo: "オリャンタイタンボ",
};
type Shot = [string, number, number, number, number, number];
function views(t: Town): Shot[] {
	const v = t.values;
	switch (v.site) {
		case "ceren": {
			const { x, z } = t.courts[1]!;
			return [
				["白い道", 0, 36.8, -1.2, 26, 1.14],
				["作業庭", x + 3.1, z, x - 2, z + 1.8, 1.17],
				["石皿", x + 0.42, z + 1.1, x - 0.99, z + 2.4, 0.62],
				["軒下", x + 1.75, z + 0.56, x - 2, z - 4, 2.36],
			];
		}
		case "mexica":
			return [
				["運河", 1.69, 18.86, -13, 23, 1.43],
				["木橋", 8, 18, -8, 18, 1.66],
				["船着き場", -10.85, 17.24, -12.6, 21.72, 0.27],
				["住宅", 9.4, 13.9, 9, 6.1, 2.44],
			];
		case "ollantaytambo": {
			const e = v.lane / 2,
				z = t.courts[2]!.entry[1];
			return [
				["石の路地", -0.23, 18.5, 0.11, 6, 1.54],
				["門", -e + 0.57, z + 1.09, e + 1, z, 1.43],
				["中庭", e + 7.85, 21.1, e + 14.3, 15.4, 1.8],
				["ウルプ", e + 14.5, 22.56, e + 17.2, 23.25, 0.92],
			];
		}
	}
}
const keys = new Set<string>();
let plan = americasTown(start.values, start.seed);
let spot = 0,
	dist = -1,
	last = 0,
	dirty = true,
	drag: { x: number; y: number } | undefined;
const p = camera.position;
camera.rotation.order = "YXZ";
function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	camera.updateProjectionMatrix();
	dirty = true;
}
function look(x: number, z: number, tx: number, tz: number, ty: number) {
	const y = americasFloor(plan, x, z);
	if (y === undefined) throw Error("通路の外に視点があります");
	p.set(x, y + 1.6, z);
	camera.lookAt(tx, ty, tz);
	dirty = true;
}
function mark() {
	el("walk").setAttribute("aria-pressed", String(dist >= 0));
	el("walk").textContent = dist >= 0 ? "止める" : "散歩";
	for (const [i, b] of [...el("views").children].entries())
		b.setAttribute("aria-pressed", String(spot === i && dist < 0));
}
function choose(i: number) {
	dist = -1;
	spot = i;
	mark();
	if (i === 4) {
		p.set(3, 57 / Math.min(1, camera.aspect), 65);
		camera.lookAt(0, 0, 28);
	} else {
		const [, x, z, tx, tz, ty] = views(plan)[i]!;
		look(x, z, tx, tz, ty);
	}
	dirty = true;
}
function show() {
	const { site } = plan.values;
	el("place").textContent = places[site] + "　種 " + plan.seed;
	for (const b of document.querySelectorAll<HTMLButtonElement>("[data-site]"))
		b.setAttribute("aria-pressed", String(site === b.dataset.site));
	el("views").replaceChildren(
		...[...views(plan).map((v) => v[0]), "俯瞰"].map((title, i) => {
			const b = document.createElement("button");
			b.textContent = title;
			b.onclick = () => choose(i);
			return b;
		}),
	);
}
async function open() {
	resize();
	const town = await createAmericasTown(plan, undefined, light.reflection);
	scene.add(town.group);
	function change(v: Options, seed: number, i = 0, setup = true) {
		const next = americasTown(v, seed);
		town.update(next);
		plan = next;
		if (setup) settings();
		town.showProps(input("props").checked);
		renderer.shadowMap.needsUpdate = true;
		show();
		choose(i);
		el("hint").textContent = "";
	}
	function settings() {
		el("ranges").replaceChildren();
		for (const [key, { least, most, means }] of Object.entries(
			controls[plan.values.site],
		)) {
			const tag = document.createElement("label"),
				slider = document.createElement("input");
			slider.type = "range";
			slider.id = key;
			tag.htmlFor = key;
			slider.min = String(least);
			slider.max = String(most);
			slider.step = key === "grade" ? ".001" : ".01";
			slider.value = String((plan.values as Record<string, unknown>)[key]);
			const label = () => {
				tag.textContent =
					means +
					"　" +
					(key === "grade"
						? (Number(slider.value) * 100).toFixed(1) + "%"
						: slider.value + " m");
			};
			label();
			slider.oninput = label;
			slider.onchange = () =>
				change(
					{ ...plan.values, [key]: Number(slider.value) },
					plan.seed,
					Math.max(0, spot),
					false,
				);
			el("ranges").append(tag, slider);
		}
	}
	for (const b of document.querySelectorAll<HTMLButtonElement>("[data-site]"))
		b.onclick = () => change({ site: b.dataset.site as Site }, plan.seed);
	el("next").onclick = () =>
		change(plan.values, plan.seed + 1, Math.max(0, spot));
	el("reset").onclick = () => {
		input("props").checked = true;
		change(start.values, start.seed);
	};
	input("props").onchange = () => {
		town.showProps(input("props").checked);
		renderer.shadowMap.needsUpdate = true;
		dirty = true;
	};
	el("save").onclick = () => {
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" }),
		);
		a.download = plan.values.site + "-" + plan.seed + ".json";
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
			change(data.values, data.seed);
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
	el("walk").onclick = () => {
		if (dist >= 0) return stop();
		dist = 0;
		spot = 0;
		mark();
	};
	function move(forward: number, right: number) {
		stop();
		const yaw = camera.rotation.y;
		if (spot === 4) {
			p.y = Math.min(105, Math.max(13, p.y - forward * 6));
			p.x += right;
		} else {
			const steps = Math.max(1, Math.ceil(Math.hypot(forward, right) / 0.07));
			for (let j = 0; j < steps; j++) {
				const x =
					p.x + (right * Math.cos(yaw) - forward * Math.sin(yaw)) / steps;
				const z =
					p.z - (forward * Math.cos(yaw) + right * Math.sin(yaw)) / steps;
				if (americasFloor(plan, x, p.z) !== undefined) p.x = x;
				if (americasFloor(plan, p.x, z) !== undefined) p.z = z;
			}
			p.y = americasFloor(plan, p.x, p.z)! + 1.6;
		}
		dirty = true;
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
		dirty = true;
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
		if (dist >= 0) {
			const a = along(plan.route, dist),
				b = along(plan.route, dist + 1.4);
			const y = americasFloor(plan, ...a.at)!;
			const eye =
				dist === 0
					? y + 1.6
					: p.y + (y + 1.6 - p.y) * (1 - Math.exp(-seconds * 14));
			p.set(a.at[0], eye, a.at[1]);
			const focus = b.done
				? target(plan)
				: new Vector3(b.at[0], eye - 0.095, b.at[1]);
			const before = camera.quaternion.clone();
			camera.lookAt(focus);
			if (dist > 0) camera.quaternion.slerp(before, Math.exp(-seconds * 5));
			dist += seconds * 1.7;
			if (a.done) stop();
			dirty = true;
		}
		if (dirty) {
			sky.position.copy(p);
			fog.density = spot === 4 ? 0.003 : 0.01;
			light.render(scene, camera, town.water);
			dirty = false;
		}
		requestAnimationFrame(tick);
	}
	window.addEventListener("pagehide", (e) => {
		if (!e.persisted) {
			town.dispose();
			light.dispose();
			sky.geometry.dispose();
			sky.material.dispose();
			renderer.dispose();
		}
	});
	settings();
	show();
	choose(0);
	renderer.shadowMap.needsUpdate = true;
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
function target(t: Town) {
	const p = t.props.find(
		(o) =>
			o.name ===
				(t.values.site === "ceren"
					? "metate"
					: t.values.site === "mexica"
						? "acalli"
						: "urpu") &&
			(t.values.site === "ceren"
				? Math.abs(o.z - 32) < 4
				: o.x > 0 || o.name === "acalli"),
	)!;
	return new Vector3(p.x, p.y + 0.35, p.z);
}
open().catch((e) => {
	el("hint").textContent = String(e);
	throw e;
});
