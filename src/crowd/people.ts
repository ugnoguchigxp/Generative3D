/** The few builds used to solve a crowd's movements, and the details seen from a distance. */
import { Color } from "three";
import { dice, settled } from "../people/asked";
import { sizeOf } from "../people/growth";
import type { Model } from "../people/model";
import { skinOf } from "../people/paint";
import { maker } from "../people/person";
import { poses } from "../people/pose";
import { rigOf } from "../people/rig";
import { type Built, builtOf } from "../acting/built";
import type { Era, Mount } from "./plan";

const years = { child: 8, young: 23, middle: 47, elder: 74 };
export type Extra = {
	seed: number;
	age?: keyof typeof years;
	/** As in the cast, -1 female, 1 male. */
	sex?: -1 | 1;
	outfit?:
		| "tee"
		| "shirt"
		| "suit"
		| "uniform"
		| "dress"
		| "jumper"
		| "tunic"
		| "viking";
	/** The dress of a Norse crew leaves both hands free. */
	headwear?: "bare" | "wool" | "iron";
	beard?: "none" | "short" | "long" | "moustache";
	hat?: "brim";
	equipment?: "bronze" | "woven" | Era;
	/** Their hands are not where that is held: whoever makes them move sees to that, and to a bow in them. */
	free?: true;
	mount?: Mount;
	hair?: "crop" | "part" | "bob" | "bun" | "long" | "receding";
	coat?: string;
	bottom?: string;
	hairColour?: string;
	skin?: number;
};

const coats = [
	"#5b6b7e",
	"#7c514a",
	"#6b7b72",
	"#907257",
	"#666278",
	"#a28361",
	"#626a54",
	"#9b6e70",
	"#496776",
];
const dark = ["#474651", "#404e60", "#605247", "#495751", "#5b4a50"];
const hair = ["#332d2e", "#462f24", "#483634", "#574335", "#73523a", "#382e2b"];
const grey = ["#968c7d", "#a99e8b", "#bfb6a6", "#797371", "#68605a"];
const wool = [
	"#8c3f2d",
	"#af783d",
	"#365966",
	"#577168",
	"#633c38",
	"#8f8368",
	"#3b4655",
	"#b39e7b",
];
const norseHair = [
	"#975637",
	"#926d42",
	"#b48c57",
	"#683f2e",
	"#53392a",
	"#c7a578",
	"#6f5141",
];
// Primary and opposing coat colours. Both sides share one mesh and material.
export const uniforms = {
	greek: ["#8d433b", "#64767b"],
	roman: ["#944437", "#49616e"],
	medieval: ["#354f76", "#8c483f"],
	napoleonic: ["#354467", "#953f38"],
	ww1: ["#7e7654", "#596660"],
	modern: ["#576449", "#988461"],
	"ancient-china": ["#80483c", "#4e6866"],
	mongol: ["#586f83", "#aa653e"],
	qing: ["#34587e", "#b78a41"],
	islamic: ["#32655f", "#913f48"],
	scythian: ["#b47b41", "#497281"],
	ashigaru: ["#434d66", "#98443a"],
	"line-infantry": ["#a44339", "#345271"],
	russian: ["#777662", "#535b6c"],
	viking: ["#526358", "#8a463c"],
	continental: ["#2c496d", "#a44339"],
	"ww1-german": ["#636e68", "#7e7654"],
} as const satisfies Record<Era, readonly [string, string]>;
const trousers: Partial<Record<keyof typeof uniforms, string>> = {
	medieval: "#484243",
	napoleonic: "#d8cfb9",
	"ancient-china": "#564d4a",
	mongol: "#584535",
	qing: "#363f50",
	islamic: "#d2b98a",
	scythian: "#833f33",
	ashigaru: "#504b46",
	"line-infantry": "#e1d5bc",
	russian: "#494735",
	viking: "#534336",
	continental: "#ded7c1",
	"ww1-german": "#515854",
};
function uniform(era: Era, coat: string = uniforms[era][0]) {
	return {
		coat,
		bottom: trousers[era] ?? coat,
		age: "young",
		sex: 1,
		hair: "crop",
		outfit: era === "roman" || era === "greek" ? "tunic" : "jumper",
	} as const;
}
export function features(input: Extra) {
	const equipment = input.equipment;
	const north = input.outfit === "viking" && equipment !== "viking";
	const dye = dice(input.seed + 117);
	const asked: Extra = north
		? {
				sex: 1,
				age: dye.of(["young", "middle", "middle", "young", "elder"] as const),
				coat: dye.of(wool),
				bottom: dye.of(dark),
				skin: dye.in(0.13, 0.42),
				hair: dye.of([
					"part",
					"bob",
					"long",
					"crop",
					"bun",
					"receding",
				] as const),
				headwear: dye.of(["iron", "bare", "bare", "wool", "iron"] as const),
				...input,
			}
		: equipment && equipment !== "bronze" && equipment !== "woven"
			? { ...uniform(equipment, input.coat), ...input }
			: input;
	const d = dice(asked.seed);
	const sex = asked.sex ?? d.of([-1, 1] as const);
	const age =
		asked.age ??
		d.of(["child", "young", "young", "middle", "middle", "elder"] as const);
	const child = age === "child",
		old = age === "elder",
		man = sex === 1;
	const outfit =
		(equipment === "viking" && input.outfit === "viking"
			? "jumper"
			: asked.outfit) ??
		d.of(
			child
				? (["tee", "jumper", "shirt"] as const)
				: man
					? (["shirt", "suit", "jumper"] as const)
					: (["shirt", "dress", "jumper", "suit"] as const),
		);
	const cut =
		asked.hair ??
		(man
			? old
				? "receding"
				: d.of(["crop", "part"] as const)
			: old
				? d.of(["bob", "bun"] as const)
				: d.of(["long", "bob", "bun", "part"] as const));
	const formal = outfit === "suit" || outfit === "uniform";
	const top =
		asked.coat ??
		(outfit === "uniform" ? "#343c4b" : d.of(formal ? dark : coats));
	const silver = old || (age === "middle" && d.next() < 0.22);
	return {
		seed: asked.seed,
		sex,
		age,
		child,
		man,
		outfit,
		headwear: north ? asked.headwear : undefined,
		beard: north
			? (asked.beard ??
				(man && !child
					? dye.of(["short", "long", "moustache", "short", "none"] as const)
					: "none"))
			: undefined,
		hat: asked.hat,
		equipment: asked.equipment,
		free: asked.free,
		mounted: asked.mount === "horse",
		cut,
		width:
			d.in(0.94, 1.06) *
			(child ? 0.87 : age === "young" ? 0.96 : age === "middle" ? 1.08 : 1),
		hair: new Color(
			asked.hairColour ??
				d.of(
					silver ? grey : north || equipment === "viking" ? norseHair : hair,
				),
		),
		skin: skinOf(asked.skin ?? d.in(0.16, 0.78), d.in(-0.3, 0.6)),
		coat: new Color(top),
		bottom: new Color(
			asked.bottom ??
				(formal || outfit === "dress" || outfit === "tunic" ? top : d.of(dark)),
		),
		trim: new Color(d.of(["#d4c6ad", "#c5c3b7", "#c2c9ca"])),
		tie: new Color(d.of(["#753d38", "#323854", "#31514d", "#674452"])),
	};
}
export type Look = ReturnType<typeof features>;

/** The stage needs the actors' measurements, including feet and palms. No tailoring,
 * accessories, facial expressions, texture canvases or high resolution meshes. */
function measurements(model: Model) {
	const make = maker(model),
		rig = rigOf(model);
	const cache = new Map<string, Built>();
	return ({ age, sex }: Look) => {
		const key = age + sex;
		let built = cache.get(key);
		if (!built) {
			const person = settled({
				seed: 17,
				age: years[age],
				sex,
				body: {},
				variety: 0.1,
				pose: "plain",
				wear: {
					top: "tee",
					over: "none",
					bottom: "straight",
					shoes: "sneakers",
					waist: "none",
					shoulders: "none",
					slung: "none",
				},
			});
			const fit = poses.plain!.make();
			for (const arm of Object.values(fit.arms)) arm.out = 10;
			if (age === "elder") {
				fit.chest[2] += 5;
				fit.head[2] -= 2;
			}
			built = builtOf(rig, {
				made: make(person),
				person,
				fit,
				lift: 0,
				pieces: [],
			});
			cache.set(key, built);
		}
		return { built, scale: sizeOf({ age: years[age], sex }) };
	};
}
const models = new WeakMap<Model, ReturnType<typeof measurements>>();
export function members(model: Model, all: readonly Extra[]) {
	let measure = models.get(model);
	if (!measure) models.set(model, (measure = measurements(model)));
	return all.map((asked) => {
		const look = features(asked);
		return { look, ...measure(look) };
	});
}
export type Member = ReturnType<typeof members>[number];
