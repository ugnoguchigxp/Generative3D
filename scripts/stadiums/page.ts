/** The page on which grounds are tried out by hand; `window.stadiumBench` is what pictures are taken with. */
import {
	AgXToneMapping,
	Color,
	PerspectiveCamera,
	Scene,
	Vector3,
	WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
	examples,
	kinds,
	type Layer,
	settled,
	sportOf,
	stadium,
	type StadiumExample,
	type StadiumValues,
	stadiumValues,
} from "../../src/algorithms/stadium";
import type { Choice, Range } from "../../src/algorithms/values";
import {
	stadiumModel,
	type StadiumModel,
} from "../../src/parts/stadiums/three";
import { choices, fieldOf } from "../trying/fields";
import { furniture } from "./furniture";
import {
	exampleNames,
	groups,
	layerNames,
	noteNames,
	valueNames,
	viewNames,
	wordNames,
} from "./words";

const element = (id: string) => document.getElementById(id)!;
const canvas = document.createElement("canvas");
element("picture").prepend(canvas);
const renderer = new WebGLRenderer({
	canvas,
	antialias: true,
	preserveDrawingBuffer: true,
});
renderer.toneMapping = AgXToneMapping;
// The shadows are drawn once for each ground: nothing in it moves.
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
const scene = new Scene();
scene.background = new Color("#a9b6c2");
const camera = new PerspectiveCamera(60, 16 / 9, 0.3, 1500);
const controls = new OrbitControls(camera, canvas);
controls.listenToKeyEvents(document.body);
controls.enableDamping = false;

let example: StadiumExample = "koshien";
let asked: Record<string, number | string> = {};
let seed = 7;
let view = "above";
let now: { made: ReturnType<typeof stadium>; model: StadiumModel } | undefined;
const hidden = new Set<Layer>();
const [dayLight, ownLight] = [
	element("day-light"),
	element("own-light"),
] as HTMLInputElement[];

const day = new Color("#a9b6c2");
const night = new Color("#161c28");
const draw = () => {
	now?.model.near(camera.position);
	renderer.render(scene, camera);
};
// (A mouse tells of itself more often than the screen shows anything.)
let asking = 0;
const drawSoon = () => {
	asking ||= requestAnimationFrame(() => {
		asking = 0;
		draw();
	});
};
controls.addEventListener("change", drawSoon);
const valuesNow = (): StadiumValues =>
	({ ...examples[example], ...asked }) as StadiumValues;

function look(name: string) {
	if (!now) return;
	view = name in now.made.views ? name : "above";
	const { eye, to, fov, without = [] } = now.made.views[view]!;
	hidden.clear();
	for (const layer of without) hidden.add(layer);
	camera.position.set(...eye);
	camera.fov = fov * (fov > 50 ? 0.8 : 1);
	camera.updateProjectionMatrix();
	// (From a seat it is oneself who turns; from above and outside one goes round the ground.)
	const target = new Vector3(...to);
	if (["seat", "top", "field", "floor", "stage"].includes(view))
		target.sub(camera.position).setLength(4).add(camera.position);
	controls.target.copy(target);
	controls.update();
	layersShown();
}
function layersShown() {
	for (const layer of Object.keys(layerNames) as Layer[])
		now?.model.show(layer, !hidden.has(layer));
	for (const box of document.querySelectorAll<HTMLInputElement>(
		"#layers input",
	))
		box.checked = !hidden.has(box.value as Layer);
	draw();
}
function lit() {
	const bright = Number(dayLight!.value);
	now?.model.light(bright, Number(ownLight!.value));
	(scene.background as Color).lerpColors(night, day, Math.min(1, bright));
	draw();
}
function make(keep = false) {
	const values = valuesNow();
	const made = stadium(values, seed);
	const model = stadiumModel(made, { things: furniture });
	if (now) {
		scene.remove(now.model.group);
		now.model.dispose();
	}
	now = { made, model };
	const { sun } = model;
	sun.castShadow = true;
	sun.shadow.mapSize.set(4096, 4096);
	Object.assign(sun.shadow.camera, {
		left: -190,
		right: 190,
		top: 190,
		bottom: -190,
		near: 1,
		far: 600,
	});
	sun.shadow.normalBias = 0.25;
	renderer.shadowMap.needsUpdate = true;
	scene.add(model.group);
	const { people } = made;
	const count = (n: number, words: (text: string) => string) =>
		n ? [words(n.toLocaleString())] : [];
	element("size").textContent =
		[
			...count(people.seats, (n) => `席 ${n}`),
			...count(people.standing, (n) => `立ち見 約${n}人`),
			...count(people.floor, (n) => `グラウンドに 約${n}人`),
			...count(people.closed, (n) => `閉じる席 ${n}`),
			...count(floorOf(made), (n) => `使える床 約${n}㎡`),
		].join("、") || "客席なし";
	element("told").textContent = made.told.length
		? `頼みどおりでは収まらないので、変えて作りました：${made.told
				.map(({ what, there }) => {
					const name = valueNames[what as keyof typeof valueNames];
					return `${name} → ${typeof there === "number" ? there : (wordNames[what as keyof typeof wordNames]?.[there] ?? there)}`;
				})
				.join("、")}`
		: "";
	element("notes").replaceChildren(
		...made.notes.map((note) =>
			Object.assign(document.createElement("li"), {
				textContent: noteNames[note] ?? note,
			}),
		),
	);
	element("code").textContent =
		`stadium(${JSON.stringify(values, null, 2)}, ${seed});`;
	choices(
		"shots",
		Object.keys(made.views).map(
			(name) => [name, viewNames[name] ?? name] as const,
		),
		view in made.views ? view : "above",
		look,
	);
	lit();
	if (keep) layersShown();
	else look(view);
}
/** How much covered floor an exhibition has, in whole square metres. */
const floorOf = ({ plan: { event } }: ReturnType<typeof stadium>) =>
	event?.use === "exhibition" ? Math.round(event.area) : 0;
let waiting: ReturnType<typeof setTimeout> | undefined;
/** It is made once nothing has been moved for a moment. */
const soon = () => {
	clearTimeout(waiting);
	element("making").hidden = false;
	waiting = setTimeout(() => {
		make(true);
		element("making").hidden = true;
	}, 180);
};

function fields() {
	const kind = examples[example].kind;
	const table = stadiumValues(kind) as unknown as Record<
		string,
		Range | Choice
	>;
	const own = settled(examples[example]) as unknown as Record<
		string,
		number | string
	>;
	element("values").replaceChildren(
		...groups.flatMap(([title, names, sports]) => {
			if (sports && !sports.includes(sportOf(kind))) return [];
			const head = document.createElement("h2");
			head.textContent = title;
			return [
				head,
				...names.map((name) =>
					fieldOf(
						name,
						{ ...table[name]!, usual: own[name]! } as Range | Choice,
						{
							valueOf: (it) => valueNames[it as keyof typeof valueNames],
							wordOf: (it, word) =>
								wordNames[it as keyof typeof wordNames]?.[word] ?? word,
						},
						asked,
						soon,
					),
				),
			];
		}),
	);
}
const uses = ["match", "concert", "exhibition"] as const;
/** The same ground, laid out for something else: what was changed by hand stays. */
function usesShown() {
	choices(
		"uses",
		uses.map((use) => [use, wordNames.use![use]!] as const),
		(asked.use as (typeof uses)[number]) ?? "match",
		(use) => {
			asked.use = use;
			make(true);
		},
	);
}
function choose(one: StadiumExample) {
	[example, asked] = [one, {}];
	usesShown();
	// (Under a dome the lamps are on by day too.)
	ownLight!.value = examples[one].kind === "dome" ? "0.6" : "0";
	fields();
	make();
}
const bench = {
	examples: Object.keys(examples),
	kinds,
	/** A picture of an example from one of its views. */
	picture(
		name: StadiumExample,
		from: string,
		[w, h]: readonly [number, number],
		values: Record<string, number | string> = {},
	) {
		[example, asked, view] = [name, values, from];
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		make();
		return canvas.toDataURL("image/png");
	},
};
declare global {
	interface Window {
		stadiumBench?: typeof bench;
	}
}
window.stadiumBench = bench;

if (!new URLSearchParams(location.search).has("still")) {
	choices(
		"kinds",
		(Object.keys(examples) as StadiumExample[]).map(
			(name) => [name, exampleNames[name]] as const,
		),
		example,
		choose,
	);
	element("layers").replaceChildren(
		...(Object.entries(layerNames) as [Layer, string][]).map(
			([layer, name]) => {
				const label = document.createElement("label");
				const box = Object.assign(document.createElement("input"), {
					type: "checkbox",
					value: layer,
					checked: true,
				});
				box.addEventListener("change", () => {
					if (box.checked) hidden.delete(layer);
					else hidden.add(layer);
					layersShown();
				});
				label.append(box, name);
				return label;
			},
		),
	);
	for (const slider of [dayLight!, ownLight!])
		slider.addEventListener("input", lit);
	element("back").addEventListener("click", () => choose(example));
	element("seed").addEventListener("click", () => {
		seed = (seed * 31 + 17) % 9973;
		make(true);
	});
	new ResizeObserver(() => {
		const wide = element("picture").clientWidth;
		renderer.setPixelRatio(Math.min(2, devicePixelRatio));
		renderer.setSize(wide, (wide * 9) / 16, false);
		draw();
	}).observe(element("picture"));
	usesShown();
	fields();
	make();
	element("making").hidden = true;
}
