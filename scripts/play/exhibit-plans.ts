/** Display models shared with film and the model library. The script only describes their placement. */
import type { V } from "../../src/algorithms/vector";
import { paints } from "../../src/algorithms/car";
import type { PropPlan } from "../../src/play/registered";

export const solarRow = [
	["sun", -2.15, 0.44],
	["mercury", -1.54, 0.09],
	["venus", -1.23, 0.15],
	["earth", -0.87, 0.16],
	["mars", -0.53, 0.12],
	["jupiter", 0.02, 0.37],
	["saturn", 1.02, 0.26],
	["uranus", 1.89, 0.19],
	["neptune", 2.37, 0.18],
] as const;
const globes = [
	...solarRow.map(([name]) => name),
	"moon",
	"io",
	"europa",
	"ganymede",
	"callisto",
] as const;
const globeValues = {
	body: { of: globes, usual: "earth", means: "which solar body to show" },
} as const;
export const globeOf = (asked: Readonly<Record<string, unknown>> = {}) =>
	globes.find((name) => name === asked.body) ?? globeValues.body.usual;

const trains = {
	kind: {
		of: ["metro", "zairai", "shinkansen", "tgv", "steam", "tram"],
		usual: "metro",
		means:
			"metro car, commuter train, Shinkansen, TGV, steam locomotive with tender, or tram",
	},
} as const;
export const trainOf = (asked: Readonly<Record<string, unknown>> = {}) =>
	trains.kind.of.find((name) => name === asked.kind) ?? trains.kind.usual;

const exhibit = (means: string, size: V): PropPlan => ({
	version: 1,
	means,
	can: [],
	fronts: true,
	room: () => ({ size, solid: true }),
});
const kindOf = (kinds: Readonly<Record<string, unknown>>) => {
	const names = Object.keys(kinds);
	return (asked: Readonly<Record<string, unknown>> = {}) =>
		names.find((name) => name === asked.kind) ?? names[0]!;
};
/** Several of one sort, by `kind`: wide, high and deep. Only what is as large as a car is seen from outside of all of it. */
const sort = (
	means: string,
	kinds: Readonly<Record<string, V>>,
	{ small }: { small?: true } = {},
): PropPlan => ({
	version: 1,
	means,
	can: [],
	fronts: true,
	values: {
		kind: {
			of: Object.keys(kinds),
			usual: Object.keys(kinds)[0]!,
			means: "which it is",
		},
	},
	room: (asked) => ({
		size: kinds[kindOf(kinds)(asked)]!,
		...(!small && { solid: true as const }),
	}),
});

/** By the name of the car (../../src/algorithms/car): what it takes up. */
const cars = {
	sedan: [2, 1.45, 4.7],
	sports: [1.9, 1.23, 4.42],
	hatch: [1.88, 1.48, 3.91],
	wagon: [2, 1.49, 4.71],
	offroad: [2, 1.87, 4.47],
	van: [1.94, 1.88, 4.71],
	pickup: [2.04, 1.8, 5.29],
	truck: [2.4, 2.91, 6.23],
	dump: [2.88, 3.12, 7.73],
	"delivery-truck": [2.14, 2.18, 4.54],
	bus: [2.94, 3, 10.57],
	"school-bus": [2.88, 3.15, 10.7],
	jeep: [2.04, 1.82, 4.12],
	beetle: [1.54, 1.5, 4.08],
	"model-t": [1.68, 1.92, 3.4],
	"toyoda-aa": [1.72, 1.74, 4.78],
} as const satisfies Record<string, V>;
export type CarKind = keyof typeof cars;
export const carOf = kindOf(cars) as (
	asked?: Readonly<Record<string, unknown>>,
) => CarKind;
const instruments = {
	guitar: [0.38, 1.02, 0.12],
	violin: [0.3, 0.74, 0.1],
	flute: [0.68, 0.03, 0.03],
	trumpet: [0.57, 0.19, 0.13],
	drum: [0.43, 0.33, 0.42],
	taiko: [0.75, 0.96, 0.6],
} as const satisfies Record<string, V>;
export const instrumentOf = kindOf(instruments) as (
	asked?: Readonly<Record<string, unknown>>,
) => keyof typeof instruments;
const animals = {
	cow: [0.68, 1.61, 2.5],
	pig: [0.46, 0.7, 1.45],
	snake: [0.22, 0.05, 1.31],
} as const satisfies Record<string, V>;
export const animalOf = kindOf(animals) as (
	asked?: Readonly<Record<string, unknown>>,
) => keyof typeof animals;
const equipment = {
	"vending-machine": [1.01, 1.83, 0.56],
	postbox: [0.52, 1.55, 0.49],
	"fire-extinguisher": [0.46, 0.92, 0.19],
	stretcher: [1.98, 1.83, 0.72],
} as const satisfies Record<string, V>;
/** Where each of them is in the library. */
export const equipmentFiles = {
	"vending-machine": "town/vending",
	postbox: "steamtown/postbox",
	"fire-extinguisher": "ringtown/extinguisher",
	stretcher: "ringtown/stretcher",
} as const satisfies Record<keyof typeof equipment, string>;
export const equipmentOf = kindOf(equipment) as (
	asked?: Readonly<Record<string, unknown>>,
) => keyof typeof equipment;

const car = sort(
	"A car, a lorry or a bus as large as in the world, of today or of old, that is parked: it cannot drive, nobody gets in, and its doors stay shut. A bus takes ten metres of the ground. For a street, a yard or a plain",
	cars,
);
export const exhibits = {
	car: {
		...car,
		values: {
			...car.values,
			paint: {
				of: [...paints],
				usual: "white",
				means: "its colour",
			},
		},
	},
	instrument: sort(
		"A musical instrument that stands or lies there to be seen: a guitar, a violin with its bow, a flute, a trumpet, a drum with sticks, or a large Japanese drum on its stand. Nobody can hold it or play it. Put the small ones at a mark where a table stands",
		instruments,
		{ small: true },
	),
	"farm-animal": sort(
		"A cow, a pig or a snake that stands or lies still like a model: it does not walk, eat or look round, and nobody can lead it",
		animals,
		{ small: true },
	),
	"public-equipment": sort(
		"Something that stands in public places: a vending machine for drinks, a pillar box for letters, a fire extinguisher or a hospital's stretcher on wheels. It only stands there: nobody can use or move it",
		equipment,
		{ small: true },
	),
	"solar-system": exhibit(
		"A display of the Sun and all eight planets in order, with Saturn's rings. It is a static line-up, not to scale or a view of orbits",
		[5.2, 1.2, 1.2],
	),
	"celestial-globe": {
		...exhibit(
			"An individual globe of the Sun, a planet, the Moon or a Galilean moon, with the surface markings and Saturn's rings",
			[2.4, 1.2, 2.4],
		),
		values: globeValues,
	},
	"moon-phases": {
		...exhibit(
			"A panel with eight images of the Moon from new through waxing, full and waning, viewed from the northern hemisphere. Read it left to right; use a front shot. This shows lunar phases, not a lunar eclipse",
			[3.64, 1.5, 0.22],
		),
		straight: 0,
	},
	"dinosaur-model": exhibit(
		"A three-dimensional, fleshed-out Iguanodon dinosaur standing as it is reconstructed today. It is a static scale model of the living animal, not a skeleton and cannot walk",
		[2.5, 0.82, 0.6],
	),
	"train-model": {
		...exhibit(
			"A stationary model of one railway car or locomotive, at 1:10 scale. It cannot drive or be boarded",
			[2.7, 0.6, 0.5],
		),
		values: trains,
	},
	"grand-piano": exhibit(
		"A black grand piano with its lid propped open, a keyboard and a matching stool. It is a display model; nobody can sit on the stool or play it",
		[1.6, 1.95, 3],
	),
} satisfies Record<string, PropPlan>;

/** Existing GLBs to embed in an offline player, selected by the same values as the preview. */
export function exhibitFiles(
	prop: unknown,
	values: Readonly<Record<string, unknown>>,
) {
	switch (prop) {
		case "grand-piano":
			return ["commons/piano"];
		case "instrument":
			return [`commons/${instrumentOf(values)}`];
		case "farm-animal":
			return [`commons/${animalOf(values)}`];
		case "public-equipment":
			return [equipmentFiles[equipmentOf(values)]];
		case "celestial-globe":
			return [`solar/${globeOf(values)}`];
		case "solar-system":
			return solarRow.map(([name]) => `solar/${name}`);
		default:
			return [];
	}
}
