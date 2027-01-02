/** The page on which sports halls are tried out by hand; `window.gymBench` is what pictures are taken with. */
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
	type Gym,
	type GymExample,
	type GymValues,
	gymValues,
	kinds,
	type Layer,
	settled,
} from "../../src/algorithms/gym";
import type { Choice, Range } from "../../src/algorithms/values";
import { gymModel, type GymModel } from "../../src/parts/gyms/three";
import { gymHall } from "../../src/stages/gym";
import { choices, fieldOf } from "../trying/fields";
import {
	exampleNames,
	groups,
	layerNames,
	levelNames,
	noteNames,
	useNames,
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
// The shadows are drawn once for each hall: nothing in it moves.
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
const scene = new Scene();
scene.background = new Color("#a9b6c2");
const camera = new PerspectiveCamera(60, 16 / 9, 0.3, 1200);
const controls = new OrbitControls(camera, canvas);
controls.listenToKeyEvents(document.body);
controls.enableDamping = false;

let example: GymExample = "junior-high";
let asked: Record<string, number | string> = {};
let seed = 7;
let view = "above";
let now: { made: Gym; model: GymModel } | undefined;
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
const valuesNow = () => ({ ...examples[example], ...asked }) as GymValues;

const around = ["above", "plan", "outside"];
function look(name: string) {
	if (!now) return;
	view = name in now.made.views ? name : "above";
	const { eye, to, fov, without = [] } = now.made.views[view]!;
	hidden.clear();
	for (const layer of without) hidden.add(layer);
	camera.position.set(...eye);
	camera.fov = fov * (fov > 50 ? 0.8 : 1);
	// (The lines on a floor lie close over it: from far away what is right before the eye does not count.)
	camera.near = around.includes(view) ? 1.5 : 0.25;
	camera.updateProjectionMatrix();
	// (Within it is oneself who turns; from above and outside one goes round the hall.)
	const target = new Vector3(...to);
	if (!around.includes(view))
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
/** What is laid out in it, in words. */
function laidOut({ plan, values }: Gym) {
	const use = useNames[values.use];
	if (plan.space)
		return `催しに使える床 約${Math.round(plan.space.area)}㎡、高さ ${plan.space.high.toFixed(1)} m`;
	if (plan.gymnastics)
		return `${use}の器具 ${plan.gymnastics.parcels.length}種目分`;
	const many = plan.laid?.courts.length ?? 0;
	return many ? `${use} ${many}面` : useNames.bare;
}
function make(keep = false) {
	const values = valuesNow();
	const made = gymHall(values, seed);
	const model = gymModel(made);
	if (now) {
		scene.remove(now.model.group);
		now.model.dispose();
	}
	now = { made, model };
	const { sun } = model;
	sun.castShadow = true;
	sun.shadow.mapSize.set(4096, 4096);
	const far = Math.max(
		...made.plan.hall.outer.map(([x, z]) => Math.hypot(x, z) + 30),
	);
	Object.assign(sun.shadow.camera, {
		left: -far,
		right: far,
		top: far,
		bottom: -far,
		near: 1,
		far: 600,
	});
	sun.shadow.normalBias = 0.15;
	renderer.shadowMap.needsUpdate = true;
	scene.add(model.group);
	const { people, plan } = made;
	const { free } = plan.hall;
	element("size").textContent = [
		people.seats
			? `席 ${people.seats.toLocaleString()}${people.pulled ? `（うち引き出し ${people.pulled.toLocaleString()}）` : ""}`
			: "客席なし",
		laidOut(made),
		`空いている床 ${(free.z1 - free.z0).toFixed(0)}×${(free.x1 - free.x0).toFixed(0)} m`,
	].join("、");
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
		`gymHall(${JSON.stringify(values, null, 2)}, ${seed});`;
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

const ownNow = () =>
	settled(valuesNow()) as unknown as Record<string, number | string>;
function fields() {
	const table = gymValues(examples[example].kind) as unknown as Record<
		string,
		Range | Choice
	>;
	const own = settled(examples[example]) as unknown as Record<
		string,
		number | string
	>;
	element("values").replaceChildren(
		...groups.flatMap(([title, names]) => {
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
/** The same hall, laid out for something else: what was changed by hand stays. */
function usesShown() {
	const own = ownNow();
	for (const [id, value, names] of [
		["uses", "use", useNames],
		["levels", "level", levelNames],
	] as const)
		choices(
			id,
			Object.entries(names) as [string, string][],
			String(own[value]),
			(one) => {
				asked[value] = one;
				make(true);
			},
		);
}
function choose(one: GymExample) {
	[example, asked] = [one, {}];
	usesShown();
	fields();
	make();
}
const bench = {
	examples: Object.keys(examples),
	kinds,
	/** A picture of an example from one of its views. */
	picture(
		name: GymExample,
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
		gymBench?: typeof bench;
	}
}
window.gymBench = bench;

if (!new URLSearchParams(location.search).has("still")) {
	choices(
		"kinds",
		(Object.keys(examples) as GymExample[]).map(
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
