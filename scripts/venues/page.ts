/** The page on which venues are tried out by hand; `window.venueBench` is what pictures are taken with. */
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
	type VenueExample,
	type VenueValues,
	venue,
	venueValues,
} from "../../src/algorithms/venue";
import type { Choice, Range } from "../../src/algorithms/values";
import { venueModel, type VenueModel } from "../../src/parts/venues/three";
import { choices, fieldOf } from "../trying/fields";
import {
	exampleNames,
	groups,
	layerNames,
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
const scene = new Scene();
scene.background = new Color("#8d949b");
const camera = new PerspectiveCamera(60, 16 / 9, 0.05, 600);
const controls = new OrbitControls(camera, canvas);
controls.listenToKeyEvents(document.body);
controls.enableDamping = false;

let example: VenueExample = "basement-club";
let asked: Record<string, number | string> = {};
let seed = 7;
let view = "audience";
let now: { made: ReturnType<typeof venue>; model: VenueModel } | undefined;
const hidden = new Set<Layer>();
const [stageLight, roomLight] = [
	element("stage-light"),
	element("room-light"),
] as HTMLInputElement[];

const draw = () => renderer.render(scene, camera);
controls.addEventListener("change", draw);
const valuesNow = (): VenueValues =>
	({ ...examples[example], ...asked }) as VenueValues;

function look(name: string) {
	if (!now) return;
	view = name in now.made.views ? name : "audience";
	const { eye, to, fov, without = [] } = now.made.views[view]!;
	hidden.clear();
	for (const layer of without) hidden.add(layer);
	camera.position.set(...eye);
	camera.fov = fov * (fov > 50 ? 0.8 : 1);
	camera.updateProjectionMatrix();
	// (One turns about a place a little ahead, so that indoors it is oneself who turns.)
	const target = new Vector3(...to);
	if (!without.length)
		target.sub(camera.position).setLength(2.5).add(camera.position);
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
	now?.model.light(Number(stageLight!.value), Number(roomLight!.value));
	draw();
}
function make(keep = false) {
	const values = valuesNow();
	const made = venue(values, seed);
	const model = venueModel(made);
	if (now) {
		scene.remove(now.model.group);
		now.model.dispose();
	}
	now = { made, model };
	scene.add(model.group);
	const people = [
		made.seats && `席 ${made.seats.toLocaleString()}`,
		made.standing && `立ち見 約${made.standing.toLocaleString()}人`,
	]
		.filter(Boolean)
		.join("、");
	element("size").textContent = people || "客席なし";
	element("told").textContent = made.told.length
		? `頼みどおりでは収まらないので、変えて作りました：${made.told
				.map(({ what, there }) => {
					const name = valueNames[what as keyof typeof valueNames];
					// (How deep a gallery hangs is told, not changed.)
					return what === "tierDeep" && made.values.tierDeep !== there
						? "下の階への張り出しが深め"
						: `${name} → ${typeof there === "number" ? there : (wordNames[what as keyof typeof wordNames]?.[there] ?? there)}`;
				})
				.join("、")}`
		: "";
	element("code").textContent =
		`venue(${JSON.stringify(values, null, 2)}, ${seed});`;
	choices(
		"shots",
		Object.keys(made.views).map(
			(name) => [name, viewNames[name] ?? name] as const,
		),
		view in made.views ? view : "audience",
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

function fields() {
	const kind = examples[example].kind;
	const table = venueValues(kind) as unknown as Record<string, Range | Choice>;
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
function choose(one: VenueExample) {
	[example, asked] = [one, {}];
	fields();
	make();
}
const bench = {
	examples: Object.keys(examples),
	kinds,
	/** A picture of an example from one of its views. */
	picture(
		name: VenueExample,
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
		venueBench?: typeof bench;
	}
}
window.venueBench = bench;

if (!new URLSearchParams(location.search).has("still")) {
	choices(
		"kinds",
		(Object.keys(examples) as VenueExample[]).map(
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
	for (const slider of [stageLight!, roomLight!])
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
	fields();
	make();
	element("making").hidden = true;
}
