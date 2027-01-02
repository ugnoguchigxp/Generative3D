import { mended, understood } from "../../algorithms/values";
import {
	controls,
	districts,
	paving,
	valuesFor,
} from "../../algorithms/venice/plan";
import {
	kinds,
	sectionOf,
	floorIn,
	type Itinerary,
	type Section,
	type Setting,
} from "../../algorithms/venice/sections";
import type { StagePlan } from "../../play";
import { lane } from "../lane";

function range(key: "canal" | "lane" | "mansions" | "tide") {
	const [least, most, means] = controls[key];
	return { least, most, means, usual: valuesFor({})[key] };
}
const options = {
	layout: {
		means: "The part of Venice where the actors stand",
		usual: "campo",
		of: kinds,
	},
	block: {
		means: "Signed district number along the walk",
		usual: 0,
		least: -1000000,
		most: 1000000,
		whole: true,
	},
	district: {
		means: "Style of the buildings on the canal",
		usual: "rio",
		of: districts,
	},
	canal: range("canal"),
	lane: range("lane"),
	mansions: range("mansions"),
	tide: range("tide"),
	quay: {
		means: "Quay widening, zero or at least 1.5 metres",
		least: 0,
		most: 5,
		usual: 0,
	},
} as const;
const read = (given: Readonly<Record<string, unknown>> = {}) =>
	understood(options, mended(options, given));
export function veniceRoute(
	seed: number,
	given?: Readonly<Record<string, unknown>>,
): Itinerary & { fixed: NonNullable<Itinerary["fixed"]> } {
	const { layout, block, quay, ...values } = read(given);
	return {
		seed,
		values: valuesFor({ ...values, quay: quay > 0 ? Math.max(1.5, quay) : 0 }),
		fixed: { number: block, kind: layout },
	};
}
export function veniceSite(route: ReturnType<typeof veniceRoute>) {
	const t = sectionOf(route, route.fixed.number);
	return { t, groundAt: stageFloor(t) };
}
function stageFloor(t: Section) {
	const {
		at: [ox, oz],
		turn,
	} = t.stage;
	const c = Math.cos(turn),
		s = Math.sin(turn);
	return (x: number, z: number) => {
		const u = ox + c * x + s * z,
			v = oz - s * x + c * z;
		const h = floorIn(t, u, v);
		if (h !== undefined) return h - paving;
		return t.islands.some(
			(a) => u >= a.x0 && u <= a.x1 && v >= a.z0 && v <= a.z1,
		)
			? 0
			: -2.5;
	};
}
const mark = (x: number, means: string) => ({
	at: [x, 0] as const,
	spot: [x, 0.56] as const,
	open: true as const,
	means,
});
const marks = {
	"venice-left": mark(-2.65, "Entering from the left"),
	"venice-pair": mark(-0.49, "At the left of the pair"),
	"venice-center": mark(0.49, "At the right of the pair"),
	"venice-right": mark(2.65, "Entering from the right"),
};
const ways = lane(marks, 0.89);
/** A view into each block for establishing shots, in the coordinates of the four marks. */
function vista(kind: Setting, canal: number): StagePlan["shots"][string] {
	const r = canal / 2;
	const views: Record<
		Setting,
		Pick<StagePlan["shots"][string], "eye" | "to">
	> = {
		court: { eye: [-1.51, 1.6, 3.42], to: [2.12, 2.7, -5] },
		calle: { eye: [1.3, 1.6, 1], to: [-1.1, 2.2, -7] },
		campo: { eye: [10.6, 1.6, 5.7], to: [-3.3, 7.1, -15] },
		market: { eye: [7.5, 1.6, 3.24], to: [-0.4, 1.86, -1.83] },
		branch: { eye: [0, 3.7, -10.9], to: [14, 1.34, -11.6] },
		twin: { eye: [r + 4.07, 1.1, 8.2], to: [4.87, 3.04, -14.6] },
	};
	return {
		means: "A view along the water or into the court",
		...views[kind],
		fov: 58,
		alone: true,
	};
}
function plan(given?: Readonly<Record<string, unknown>>): StagePlan {
	const { layout, quay, canal } = read(given);
	const court = layout === "court";
	return {
		version: 1,
		means:
			"Venice, on a canal, at the market, in a passage or court, before a church or by the bridges",
		marks,
		ways,
		reach: [["venice-pair", "venice-center"]],
		streams: {},
		shots: {
			"venice-view": vista(layout, canal),
			wide: {
				means: "The street and all four marks",
				eye: [0, 1.65, court ? 4.12 : 5.95],
				to: [0, 1.18, 0],
				fov: court ? 51 : 44,
			},
			medium: {
				means: "The two in conversation",
				eye: [0.12, 1.48, 3.63],
				to: [0, 1.24, 0],
				fov: 32,
			},
			above: {
				means: "The walk and its surroundings from above",
				eye: [2.4, 12.5, 14.5],
				to: [0, 0.3, -2.5],
				fov: 46,
			},
		},
		opening: "wide",
		...(quay > 0 && quay < 1.5 && { instead: { quay: 1.5 } }),
		values: options,
		as: plan,
	};
}
export const venicePlan = plan();
