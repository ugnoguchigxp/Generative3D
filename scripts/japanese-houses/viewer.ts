import { withContact } from "./contact";
import { PCFShadowMap, PerspectiveCamera, Vector3, WebGLRenderer } from "three";

import {
	doorLine,
	walkingEye,
	groundAt,
	houses,
	passable,
	type Kind,
} from "../../src/algorithms/japanese-house/plan";
import { houseModels, type HouseFile } from "../../src/places/edo/precinct";
import { houseScene } from "../../src/places/edo/houses";
declare global {
	interface Window {
		houseModels: Record<HouseFile, string>;
	}
}
const element = (id: string) => document.getElementById(id)!;
const input = (id: string) => element(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const renderer = new WebGLRenderer({
	canvas,
	antialias: false,
	powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const camera = new PerspectiveCamera(60, 1, 0.025, 180);
camera.rotation.order = "YXZ";
const draw = withContact(renderer, camera);
const select = element("kind") as HTMLSelectElement;
const footer = document.querySelector("footer")!;
const names = Object.keys(houses) as Kind[];
for (const name of names) select.add(new Option(houses[name][0], name));
const initial = new URL(location.href).searchParams;
const requested = initial.get("kind") ?? document.body.dataset.kind;
select.value = names.find((n) => n === requested) ?? "retainer";
async function run() {
	const models = await houseModels(
		Object.fromEntries(
			Object.entries(window.houseModels).map(([name, url]) => [
				name,
				Uint8Array.from(atob(url), (x) => x.charCodeAt(0)).buffer,
			]),
		) as Record<HouseFile, ArrayBuffer>,
	);
	let made: ReturnType<typeof houseScene>,
		index = 0,
		dusk = false,
		open = 1,
		goal = 1,
		dirty = true;
	const pivot = new Vector3();
	let distance = 0;
	function resize() {
		const ratio = Math.min(
			devicePixelRatio,
			1920 / innerWidth,
			1440 / innerHeight,
		);
		renderer.setSize(
			Math.round(innerWidth * ratio),
			Math.round(innerHeight * ratio),
			false,
		);
		camera.aspect = innerWidth / innerHeight;
		camera.updateProjectionMatrix();
		dirty = true;
	}
	resize();
	window.onresize = resize;
	function snap(i: number) {
		const v = made.views[i];
		if (!v) return;
		index = i;
		pivot.set(...v.aim);
		camera.position.set(...v.eye);
		camera.lookAt(pivot);
		distance = v.name === "俯瞰" ? camera.position.distanceTo(pivot) : 0;
		camera.fov = v.fov;
		camera.updateProjectionMatrix();
		Array.from(footer.children).forEach((c, j) =>
			c.setAttribute("aria-pressed", String(j === i)),
		);
		dirty = true;
	}
	function dimensions() {
		element("unit").textContent = input("bay").value + " cm";
		element("depth").textContent = "＋" + input("extra").value + " 間";
		element("height").textContent = input("rise").value + " cm";
	}
	function build(reset = false) {
		const seed = input("seed").valueAsNumber;
		if (!Number.isSafeInteger(seed)) {
			input("seed").value = "7";
		}
		made?.dispose();
		made = houseScene(
			{
				kind: select.value as Kind,
				bay: +input("bay").value / 100,
				extra: +input("extra").value,
				rise: +input("rise").value / 100,
			},
			Number(input("seed").value),
			models,
		);
		made.slide(open);
		made.light(dusk);
		renderer.shadowMap.needsUpdate = true;
		element("number").textContent =
			String(select.selectedIndex + 1).padStart(2, "0") + " / " + names.length;
		const { p } = made.site;
		doorLabel();
		element("size").textContent = p.temple
			? "本堂 五間 × " + (p.front + p.back) + "間　外陣から内陣へ"
			: p.office
				? "左に裁許所と公事場、右に詰所　間口 " + (p.r - p.l).toFixed(2) + " m"
				: p.tea
					? "二畳の茶席　" +
						p.u.toFixed(2) +
						" m 四方。奥行で勝手を延長。躙口では自動でかがみます。"
					: p.audience
						? "上段 15畳　一之間 " +
							p.front * 7 +
							"畳　奥行 " +
							p.d.toFixed(2) +
							" m"
						: p.family +
							"　母屋の間口 " +
							(p.r - p.l).toFixed(2) +
							" m × 奥行 " +
							p.d.toFixed(2) +
							" m";
		footer.replaceChildren(
			...made.views.map(({ name }, i) => {
				const b = document.createElement("button");
				b.textContent = name;
				b.onclick = () => snap(i);
				return b;
			}),
		);
		dimensions();
		snap(reset ? 0 : Math.min(index, made.views.length - 1));
	}
	build();
	const first = Number(initial.get("view"));
	if (Number.isInteger(first)) snap(first);
	select.onchange = () => {
		select.blur();
		build(true);
	};
	for (const [name, dir] of [
		["prev", -1],
		["next", 1],
	] as const)
		element(name).onclick = () => {
			select.selectedIndex =
				(select.selectedIndex + dir + names.length) % names.length;
			build(true);
		};
	for (const name of ["bay", "extra", "rise", "seed"]) {
		input(name).oninput = dimensions;
		input(name).onchange = () => build();
	}
	element("reset").onclick = () => {
		for (const name of ["bay", "extra", "rise", "seed"])
			input(name).value = input(name).defaultValue;
		build(true);
	};
	function doorLabel() {
		const p = made.site.p;
		element("door").textContent =
			(p.temple
				? "格子戸"
				: p.court
					? "奥の襖"
					: p.office
						? "玄関戸"
						: p.tea
							? "躙口"
							: p.audience
								? "襖"
								: "障子") + (goal ? "を閉める" : "を開ける");
	}
	element("door").onclick = () => {
		const { p } = made.site;
		if (
			goal === 1 &&
			Math.abs(camera.position.z - doorLine(p)) < 0.3 &&
			Math.abs(camera.position.x - (p.office ? p.door : 0)) <
				(p.office ? p.u : p.w)
		) {
			camera.position.z =
				doorLine(p) +
				((p.tea || p.office || p.temple) && camera.position.z < doorLine(p)
					? -0.32
					: 0.32);
			camera.position.y = walkingEye(
				made.site,
				camera.position.x,
				camera.position.z,
			);
		}
		goal = 1 - goal;
		doorLabel();
	};
	element("dusk").onclick = () => {
		dusk = !dusk;
		made.light(dusk);
		element("dusk").textContent = dusk ? "昼景" : "夕景";
		dirty = renderer.shadowMap.needsUpdate = true;
	};
	element("save").onclick = () => {
		const link = document.createElement("a");
		const { values, seed } = made.site.p;
		link.href = URL.createObjectURL(
			new Blob(
				[
					JSON.stringify(
						{
							values,
							seed,
							open,
							dusk,
							eye: camera.position.toArray(),
							aim: camera
								.getWorldDirection(new Vector3())
								.add(camera.position)
								.toArray(),
							fov: camera.fov,
						},
						null,
						2,
					),
				],
				{ type: "application/json" },
			),
		);
		link.download = values.kind + ".json";
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 500);
	};
	const toggle = () => document.body.classList.toggle("hide");
	element("hide").onclick = element("show").onclick = toggle;
	let oldX = 0,
		oldY = 0;
	canvas.onpointerdown = (e) => {
		document.querySelector("details")!.open = false;
		canvas.setPointerCapture(e.pointerId);
		oldX = e.clientX;
		oldY = e.clientY;
	};
	canvas.onpointermove = (e) => {
		if (!canvas.hasPointerCapture(e.pointerId)) return;
		const turn = camera.fov * 0.000045;
		camera.rotation.y -= (e.clientX - oldX) * turn;
		camera.rotation.x = Math.max(
			-1.51,
			Math.min(
				distance ? -0.15 : 1.51,
				camera.rotation.x - (e.clientY - oldY) * turn,
			),
		);
		if (distance)
			camera.position
				.copy(pivot)
				.addScaledVector(camera.getWorldDirection(new Vector3()), -distance);
		oldX = e.clientX;
		oldY = e.clientY;
		dirty = true;
	};
	canvas.onwheel = (e) => {
		e.preventDefault();
		camera.fov = Math.min(87, Math.max(19, camera.fov + e.deltaY * 0.032));
		camera.updateProjectionMatrix();
		dirty = true;
	};
	const keys = new Set<string>();
	window.onkeydown = (e) => {
		if (
			e.target instanceof HTMLInputElement ||
			(e.target === select && !e.key.match(/^[wasd]$/i))
		)
			return;
		if (e.code === "KeyH" && !e.repeat) toggle();
		if (/^[0-9]$/.test(e.key)) snap(e.key === "0" ? 9 : +e.key - 1);
		keys.add(e.code);
	};
	window.onkeyup = (e) => keys.delete(e.code);
	window.onblur = () => keys.clear();
	const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
	let time = performance.now();
	function frame(now: number) {
		const dt = Math.min(0.05, (now - time) / 1000);
		time = now;
		if (goal !== open) {
			open +=
				Math.sign(goal - open) * Math.min(dt * 1.35, Math.abs(goal - open));
			made.slide(open);
			dirty = renderer.shadowMap.needsUpdate = true;
		}
		const front = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown");
		const side = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft");
		if (front || side) {
			if (distance) snap(1);
			const pt = camera.position;
			const v = new Vector3(side, 0, -front)
				.normalize()
				.multiplyScalar(dt * (made.site.p.tea && pt.z < 1.14 ? 0.56 : 1.62))
				.applyAxisAngle(new Vector3(0, 1, 0), camera.rotation.y);
			const valid = (x: number, z: number) =>
				passable(made.site, x, z, open) &&
				Math.abs(groundAt(made.site, x, z) - groundAt(made.site, pt.x, pt.z)) <=
					0.255;
			if (valid(pt.x + v.x, pt.z)) pt.x += v.x;
			if (valid(pt.x, pt.z + v.z)) pt.z += v.z;
			const h = walkingEye(made.site, pt.x, pt.z);
			pt.y += (h - pt.y) * Math.min(1, dt * 14);
			dirty = true;
		}
		if (dirty) {
			draw(made.scene);
			dirty = false;
			element("loading").hidden = true;
			canvas.dataset.frame = String(1 + Number(canvas.dataset.frame ?? 0));
		}
		requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);
}
run().catch((e) => {
	element("loading").textContent = String(e);
	console.error(e);
});
