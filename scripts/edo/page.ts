import { PCFShadowMap, PerspectiveCamera, WebGLRenderer } from "three";
import {
	edoStreet,
	edoValues,
	lanePoint,
	walkable,
	type EdoValues,
} from "../../src/algorithms/edo";
import { makeEdoScene } from "../../src/places/edo/scene";
import { daylight } from "../../src/places/edo/light";
import { initial, loadModels } from "./input";

const canvas = document.querySelector("canvas")!;
const renderer = new WebGLRenderer({ canvas });
const light = daylight(renderer);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const view = new PerspectiveCamera(57, 1, 0.042, 650);
const find = (id: string) => document.getElementById(id)!;
const seed = find("seed") as HTMLInputElement;
const show = find("goods") as HTMLInputElement;
const options = { ...initial.values };
let plan = edoStreet(options, initial.seed);
let town: ReturnType<typeof makeEdoScene>;
let spot = 0,
	yaw = 0,
	pitch = 0;
const names = [
	"表通り",
	"店先",
	"裏木戸",
	"井戸端",
	"裏長屋",
	"見返り",
	"俯瞰",
];
const nav = document.querySelector("nav")!;
const aside = document.querySelector("aside")!;

function draw() {
	view.rotation.set(pitch, yaw - Math.PI / 2, 0, "YXZ");
	town.update(view.position, show.checked);
	return light.render(town.scene, view);
}
function look(index: number) {
	spot = index;
	const { road, long, deep, opposite } = plan.values;
	const [x, , z] = lanePoint(plan.focus, 0);
	const height = Math.max(
		(long + 32) / view.aspect,
		deep + opposite + road + 9,
	);
	const places = [
		[-long * 0.357, 1.365, -road * 0.125, 0.227, 0.156],
		[x - 3.8, 1.52, z + Math.min(3.64, road - 1.53), 1.09, 0.038],
		[x, 1.57, z + 3.27, Math.PI / 2, 0.014],
		[x + 0.3, 1.56, z - 9.41, 2.554, -0.225],
		[x + 0.117, 1.52, z - 13.38, Math.PI / 2, -0.042],
		[x, 1.61, z - 12.27, -Math.PI / 2, -0.03],
		[
			0,
			height * 0.91,
			(opposite - deep) / 2 + height * 0.19,
			Math.PI / 2,
			-1.37,
		],
	];
	const p = places[index]!;
	view.position.set(p[0]!, p[1]!, p[2]!);
	yaw = p[3]!;
	pitch = p[4]!;
	view.fov = index === 6 || index === 0 ? 62 : 57;
	view.updateProjectionMatrix();
	Array.from(nav.children).forEach((btn, i) =>
		btn.setAttribute("aria-pressed", String(index === i)),
	);
	return draw();
}
function move(forward: number, right: number) {
	if (spot === 6) {
		view.position.y = Math.max(
			12,
			Math.min(540, view.position.y - forward * 5),
		);
		const half = plan.values.long / 2;
		view.position.x = Math.min(half, Math.max(-half, view.position.x + right));
		return;
	}
	const p = view.position;
	const x = p.x + forward * Math.cos(yaw) + right * Math.sin(yaw);
	const z = p.z - forward * Math.sin(yaw) + right * Math.cos(yaw);
	if (walkable(plan, x, p.z)) p.x = x;
	if (walkable(plan, p.x, z)) p.z = z;
}
function resize() {
	const width = innerWidth,
		height = innerHeight;
	renderer.setSize(width, height, false);
	view.aspect = width / height;
	view.updateProjectionMatrix();
	if (spot === 6) look(spot);
	else draw();
}

async function start() {
	const models = await loadModels();
	const controls: Array<() => void> = [];
	function build() {
		const next = edoStreet(options, Number(seed.value));
		find("issue").textContent = "";
		town?.dispose();
		plan = next;
		town = makeEdoScene(plan, models, light.reflection);
		renderer.shadowMap.needsUpdate = true;
		const shops = plan.lots.flatMap((l) => l.shops),
			rows = plan.lots.flatMap((l) => l.rows);
		const open = shops.filter((s) => s.trade !== "closed").length;
		find("info").textContent =
			`${plan.lots.length} 筆　表店 ${open} 軒　閉じた家 ${shops.length - open} 軒\n` +
			`裏長屋 ${rows.length} 棟　${rows.flatMap((r) => r.doors).length} 戸`;
		for (const sync of controls) sync();
		look(spot);
	}
	seed.value = String(initial.seed);
	seed.onchange = () => {
		if (!seed.checkValidity() || !Number.isSafeInteger(Number(seed.value)))
			seed.value = String(plan.seed);
		else build();
	};
	find("next").onclick = () => {
		seed.value = String(
			plan.seed === Number.MAX_SAFE_INTEGER ? 0 : plan.seed + 1,
		);
		build();
	};
	find("open").onclick = () => {
		aside.hidden = false;
	};
	find("close").onclick = () => {
		aside.hidden = true;
	};
	find("reset").onclick = () => {
		Object.assign(options, initial.values);
		seed.value = String(initial.seed);
		show.checked = true;
		build();
	};
	find("save").onclick = () => {
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" }),
		);
		a.download = "edo-" + plan.seed + ".json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	};
	const file = find("file") as HTMLInputElement;
	find("load").onclick = () => file.click();
	file.onchange = async () => {
		const saved = file.files?.[0];
		if (!saved) return;
		file.value = "";
		try {
			const data = JSON.parse(await saved.text());
			if (
				!data.values ||
				typeof data.values !== "object" ||
				Array.isArray(data.values)
			)
				throw new Error();
			// Use the seed and validated inputs only. Never take meshes or paths from a file.
			const restored = edoStreet(data.values, data.seed);
			Object.assign(options, restored.values);
			seed.value = String(restored.seed);
			show.checked = true;
		} catch {
			find("issue").textContent =
				"江戸町歩きで保存した配置の JSON を選んでください。";
			return;
		}
		build();
	};
	show.onchange = () => {
		renderer.shadowMap.needsUpdate = true;
		draw();
	};
	const choices = {
		market: "商いの町",
		craft: "職人の町",
		paper: "紙問屋",
		silk: "呉服店",
		closed: "閉じた家",
	};
	for (const [key, spec] of Object.entries(edoValues)) {
		const label = document.createElement("label");
		label.textContent = spec.means;
		const field = key as keyof EdoValues;
		if ("of" in spec) {
			const select = document.createElement("select");
			for (const option of spec.of)
				select.add(new Option(choices[option], option));
			select.onchange = () => {
				Object.assign(options, { [key]: select.value });
				build();
			};
			controls.push(() => {
				select.value = String(options[field]);
			});
			label.append(select);
		} else {
			const slider = document.createElement("input"),
				out = document.createElement("output");
			slider.type = "range";
			slider.min = String(spec.least);
			slider.max = String(spec.most);
			slider.step = key === "lane" ? ".001" : ".1";
			slider.oninput = () => {
				out.textContent = slider.value + " m";
			};
			slider.onchange = () => {
				Object.assign(options, { [key]: Number(slider.value) });
				build();
			};
			controls.push(() => {
				slider.value = String(options[field]);
				out.textContent = slider.value + " m";
			});
			label.append(slider, out);
		}
		find("values").append(label);
	}
	names.forEach((name, i) => {
		const button = document.createElement("button");
		button.textContent = name;
		button.onclick = () => {
			aside.hidden = true;
			look(i);
		};
		nav.append(button);
	});
	renderer.setSize(innerWidth, innerHeight, false);
	view.aspect = innerWidth / innerHeight;
	build();
	find("wait").hidden = true;
	addEventListener("resize", resize);
	let drag: number | undefined;
	canvas.onpointerdown = (e) => {
		aside.hidden = true;
		drag = e.pointerId;
		canvas.setPointerCapture(drag);
	};
	canvas.onlostpointercapture = () => {
		drag = undefined;
	};
	canvas.onpointermove = (e) => {
		if (e.pointerId !== drag) return;
		yaw -= e.movementX * 0.004;
		pitch = Math.max(-1.56, Math.min(1.43, pitch - e.movementY * 0.004));
		draw();
	};
	canvas.onwheel = (e) => {
		e.preventDefault();
		move(Math.max(-0.45, Math.min(0.45, -e.deltaY * 0.005)), 0);
		draw();
	};
	const keys = new Set<string>();
	let last = 0,
		pending = false;
	function step(t: number) {
		if (!keys.size) {
			pending = false;
			return;
		}
		const delta = Math.max(0, Math.min(0.09, (t - last) / 1000)) * 3;
		last = t;
		const on = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
		move(
			delta * (on("w", "arrowup") - on("s", "arrowdown")),
			delta * (on("d", "arrowright") - on("a", "arrowleft")),
		);
		draw();
		requestAnimationFrame(step);
	}
	window.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			aside.hidden = true;
			return;
		}
		if (!aside.hidden) return;
		const k = e.key.toLowerCase();
		if (k === "h" && !e.repeat) {
			const h = document.querySelector("header")!,
				f = document.querySelector("footer")!;
			h.style.display = f.style.display = h.style.display ? "" : "none";
		}
		if (
			![
				"arrowleft",
				"arrowright",
				"arrowup",
				"arrowdown",
				"w",
				"a",
				"s",
				"d",
			].includes(k)
		)
			return;
		e.preventDefault();
		if (!pending) {
			pending = true;
			last = performance.now();
			requestAnimationFrame(step);
		}
		keys.add(k);
	});
	window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
	addEventListener("blur", () => keys.clear());
	window.edo = {
		look,
		draw,
		move,
		position: () => view.position.toArray(),
	};
}
declare global {
	interface Window {
		edo?: {
			look: typeof look;
			draw: typeof draw;
			move: typeof move;
			position: () => number[];
		};
	}
}
void start().catch((e) => {
	find("wait").textContent = String(e);
	throw e;
});
