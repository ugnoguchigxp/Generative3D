import { mapOf } from "./map";
import { entrances } from "./entries";
import { WebGLRenderer } from "three";
import {
	regions,
	visits,
	datePlace,
	type Region,
} from "../../src/algorithms/european-town/regions";
import type { District } from "../../src/algorithms/european-town";
import { europeanStreet } from "../../src/places/town/european";
import { europeanView } from "../../src/places/town/european-view";
import { createCityScene } from "../../src/places/town/scene";
import { createSceneryClock } from "../../src/parts/climate/clock";
import type {
	SceneryTime,
	ScenerySeason,
	SceneryWeather,
} from "../../src/parts/climate/choice";
import { createWalker, type Pace } from "../../src/parts/walking/walker";
import { europeanWay } from "./way";
import { drawEurope } from "../../src/parts/european-town/three";
import { townOf } from "../../src/places/town/european";

const form = document.querySelector("form")!;
form.onsubmit = (e) => e.preventDefault();
const get = (id: string) => document.getElementById(id) as HTMLSelectElement;
function options(id: string, choices: Record<string, string>) {
	get(id).replaceChildren(
		...Object.entries(choices).map(([k, v]) => new Option(v, k)),
	);
}
options(
	"region",
	Object.fromEntries(Object.entries(regions).map(([k, v]) => [k, v[0]])),
);
options("site", {
	court: "門と庭",
	square: "広場",
	row: "家並み",
	lane: "路地",
	fork: "横道",
	garden: "庭園",
	edge: "広場の縁",
	avenue: "大通り",
	bend: "曲がり角",
});
options("pace", { walk: "徒歩", jog: "ジョギング", bike: "自転車" });
options("time", { day: "昼", morning: "朝", sunset: "夕焼け", night: "夜" });
options("season", { summer: "夏", autumn: "秋", winter: "冬", spring: "春" });
options("weather", { fine: "晴れ", rain: "雨", snow: "雪", fog: "霧" });
options("stage", { 0: "手前", 1: "入口", 2: "内側", 3: "振り返る" });
function years() {
	const city = get("region").value as Region;
	const [, ...choices] = regions[city];
	options(
		"year",
		Object.fromEntries(
			choices.map((y) => [
				y,
				y +
					"年" +
					(city === "budapest" ? (y === 1750 ? "・ブダ" : "・ペスト") : ""),
			]),
		),
	);
}
const renderer = new WebGLRenderer({
	antialias: true,
	preserveDrawingBuffer: true,
});
document.body.prepend(renderer.domElement);
const clock = createSceneryClock(() => new Date(2026, 5, 12, 12));
let road = europeanStreet(41, "vienna-1750");
let stops = entrances(road.town);
function route(next: typeof road) {
	road = next;
	scene.restart(road);
	stops = entrances(road.town);
	options("entry", {
		"": "散歩道",
		...Object.fromEntries([...stops].map(([id, v]) => [id, v.name])),
	});
	get("entry").hidden = !stops.size;
	get("stage").hidden = true;
}
let view: ReturnType<typeof drawEurope>;
const scene = createCityScene(renderer, road, {
	...europeanView,
	create(r, h, a) {
		view = drawEurope(r, h, townOf(a));
		return {
			...view,
			along(next) {
				view.change(townOf(next));
			},
		};
	},
});
await view!.loaded;
let animation = 0;
let running = false,
	last = 0,
	elapsed = 0,
	angle = 0;
function start(s: number) {
	const way = europeanWay(road);
	return createWalker(way, s, get("pace").value as Pace);
}
let walker = start(0);
const map = document.querySelector<HTMLCanvasElement>("#map")!;
const plan = mapOf(map, goToRoad);
let pitch = 0;
const canvas = renderer.domElement;
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
	if (!canvas.hasPointerCapture(e.pointerId)) return;
	angle -= e.movementX * 0.005;
	pitch = Math.min(1.15, Math.max(-1, pitch + e.movementY * 0.005));
	if (!running) draw();
};
get("plan").onclick = () => {
	map.hidden = !map.hidden;
	draw();
};
function draw(dt = 0, still = true) {
	clock.environment({
		time: get("time").value as SceneryTime,
		season: get("season").value as ScenerySeason,
		weather: get("weather").value as SceneryWeather,
	});
	elapsed += dt;
	if (!still) walker.step(dt);
	const pose = walker.pose(dt, still);
	const p = road.at(pose.walked);
	const stop = stops.get(get("entry").value)?.at(Number(get("stage").value));
	if (stop) {
		pose.eye[0] = p.x - Math.sin(p.heading) * stop.aside;
		pose.eye[2] = p.z + Math.cos(p.heading) * stop.aside;
		pose.yaw = p.heading + stop.yaw;
		pose.pitch = stop.pitch;
		pose.roll = 0;
	}
	pose.yaw += angle;
	pose.pitch += pitch;
	scene.draw(pose, elapsed, clock.frame(elapsed, dt, true, false), still, dt);
	plan(road.town, pose.walked, stop?.aside ?? 0);
	if (document.activeElement !== get("distance"))
		get("distance").value = pose.walked.toFixed(2);
	document.querySelector("output")!.value =
		(pose.walked / 1000).toFixed(2) + " km";
}
function seek(s: number) {
	walker = start(s);
	draw();
}
function follow() {
	if (get("entry").value) {
		get("entry").value = "";
		get("stage").hidden = true;
		angle = pitch = 0;
	}
}
function goToRoad(s: number) {
	follow();
	seek(s);
}
function stopAt(id: string, stage: number) {
	const stop = stops.get(id)?.at(stage);
	if (running) get("go").click();
	get("entry").value = stop ? id : "";
	get("stage").hidden = !stop;
	get("stage").value = String(stage);
	angle = pitch = 0;
	seek(stop?.s ?? walker.walked);
}
get("entry").onchange = () => stopAt(get("entry").value, 0);
get("stage").onchange = () =>
	stopAt(get("entry").value, Number(get("stage").value));
function target() {
	follow();
	const site = road.town
		.range(0, 1000)
		.find((a) => a.district === (get("site").value as District))!;
	angle = 0;
	pitch = 0;
	const { region, district, open } = site;
	get("site").querySelector('option[value="edge"]')!.textContent =
		region === "amsterdam" ? "運河沿い" : "広場の縁";
	let offset = 2;
	if (district === "square") offset = site.reference ? -5 : 7;
	if (district === "edge" && region === "amsterdam") {
		offset = (site.to - site.from) * 0.14;
		angle = 0.645 * open;
	} else if (district === "garden" && region === "london") {
		offset = 6;
		angle = 0.38 * open;
	} else if (district === "square" && region === "paris") {
		angle = -0.32 * open;
	}
	seek(site.from + offset);
}
function show(
	id: (typeof visits)[number],
	seed = 41,
	site = "court",
	yaw?: number,
	tilt = 0,
) {
	const { region, seen } = datePlace(id);
	get("region").value = region;
	years();
	get("year").value = String(seen);
	get("seed").value = String(seed);
	get("site").value = site;
	route(europeanStreet(seed, id));
	target();
	if (tilt || (yaw !== undefined && angle !== yaw)) {
		pitch = tilt;
		if (yaw !== undefined) angle = yaw;
		draw();
	}
}
function choice() {
	const id = visits.find(
		(v) => v === get("region").value + "-" + get("year").value,
	)!;
	return id;
}
function reset() {
	const seed = Number(get("seed").value);
	if (!Number.isSafeInteger(seed)) {
		get("seed").value = String(road.seed);
		return;
	}
	show(choice(), seed, get("site").value);
}
function resize() {
	scene.resize(innerWidth, innerHeight, 1);
	draw();
}
function frame(time: number) {
	if (!running) return;
	draw(Math.min(0.25, (time - last) / 1000), false);
	last = time;
	animation = requestAnimationFrame(frame);
}
get("go").onclick = () => {
	cancelAnimationFrame(animation);
	running = !running;
	get("go").textContent = running ? "停止" : "歩く";
	if (running) {
		follow();
		last = performance.now();
		animation = requestAnimationFrame(frame);
	}
};
get("again").onclick = () => {
	get("seed").value = String(Number(get("seed").value) + 1);
	reset();
};
get("turn").onclick = () => {
	angle += Math.PI / 4;
	draw();
};
get("region").onchange = () => {
	years();
	const targets: Partial<Record<Region, District>> = {
		madrid: "square",
		london: "garden",
		vienna: "court",
		paris: "square",
		amsterdam: "edge",
	};
	get("site").value = targets[get("region").value as Region] ?? "court";
	reset();
};
get("seed").onchange = reset;
get("year").onchange = () => {
	const entry = get("entry").value;
	route(europeanStreet(road.seed, choice()));
	const stop = stops.get(entry)?.at(Number(get("stage").value));
	if (stop) {
		get("entry").value = entry;
		get("stage").hidden = false;
	}
	seek(stop?.s ?? walker.walked);
};
get("season").onchange =
	get("time").onchange =
	get("weather").onchange =
		() => draw();
get("pace").onchange = () => {
	walker.pace = get("pace").value as Pace;
};
get("distance").onchange = () => {
	const s = Number(get("distance").value);
	if (Number.isFinite(s) && Math.abs(s) < 2 ** 44 - 1000) goToRoad(s);
};
get("site").onchange = target;
window.onresize = resize;
scene.resize(innerWidth, innerHeight, 1);
const settings = ["season", "time", "weather", "pace", "site", "stage"];
get("mark").onclick = () => {
	if (running) get("go").click();
	draw();
	const params = new URLSearchParams({
		v: choice(),
		seed: String(road.seed),
		s: String(walker.walked),
		lot: get("entry").value,
		yaw: String(angle),
		pitch: String(pitch),
	});
	for (const k of settings) params.set(k, get(k).value);
	location.hash = params.toString();
	get("recall").hidden = false;
};
function recall() {
	const params = new URLSearchParams(location.hash.slice(1));
	const saved = params.get("v")?.replace(/^(buda|pest)-/, "budapest-");
	const id = visits.find((v) => v === saved);
	const [seed, s, yaw, tilt] = ["seed", "s", "yaw", "pitch"].map((k) =>
		Number(params.get(k)),
	) as [number, number, number, number];
	if (
		!id ||
		!Number.isSafeInteger(seed) ||
		![s, yaw, tilt].every(Number.isFinite) ||
		Math.abs(s) >= 2 ** 44 - 1000
	)
		return false;
	for (const k of settings) {
		const value = params.get(k);
		if (value && Array.from(get(k).options).some((o) => o.value === value))
			get(k).value = value;
	}
	if (running) get("go").click();
	show(id, seed, get("site").value);
	const entry = params.get("lot") ?? "";
	if (stops.has(entry)) stopAt(entry, Number(get("stage").value));
	else seek(s);
	angle = yaw;
	pitch = tilt;
	draw();
	get("recall").hidden = false;
	return true;
}
get("recall").onclick = () => {
	recall();
};
if (!recall()) {
	show("vienna-1890", 41, "avenue", 0.035, 0.104);
	goToRoad(walker.walked + 3);
}
Object.assign(window, {
	tour: {
		show,
		seek: goToRoad,
		draw,
		stats: () => view.stats(),
		boundary: () => road.town.boundary(1),
		walked: () => walker.walked,
		gate(stage: number) {
			const ids = [...stops.keys()];
			stopAt(ids.find((k) => k.endsWith("/via-1/0")) ?? ids[0]!, stage);
		},
		dispose: () => {
			scene.dispose();
			renderer.dispose();
		},
		render: () => renderer.info.render,
	},
});
