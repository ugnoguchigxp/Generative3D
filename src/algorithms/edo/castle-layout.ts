import type { LandmarkChanges } from "../landmark";
import { distanceOf, terrainPlan } from "./castle-terrain";
import { precincts } from "./precincts";
import type { V } from "../vector";

type KeepStyle = NonNullable<LandmarkChanges<"japanese-castle">["style"]>;
export type CastleSite = {
	width: number;
	depth: number;
	style?: KeepStyle | "odawara";
	/** Mountain height or the reach of the Odawara perimeter. */
	relief?: number;
	streetLength?: number;
};

export const castleStyles = [
	"edo",
	"himeji",
	"osaka",
	"azuchi",
	"kumamoto",
	"odawara",
	"gifu",
	"hirajiro",
	"late-edo",
] as const;
export const siteValues = {
	style: { usual: "edo", of: castleStyles, means: "城の縄張り" },
} as const;

export const crossing = 28;
export const riser = 0.17,
	tread = 0.33;

export function castleLayout(size: CastleSite) {
	const { width, depth, style = "edo", streetLength = 60 } = size;
	if (style !== "edo" && style !== "late-edo") return terrainPlan(style, size);
	const side = 43,
		lip = 54;
	if (width > 2 * (side - 9) || depth > lip + 8)
		throw new RangeError("The keep exceeds the reserved northern site");
	const keepZ = -lip + 9 + depth / 2;
	const east = side + 54;
	const left = -side - 27,
		right = east + 22,
		back = -lip - 19,
		front = lip + 46;
	const entrance = side - 15,
		turn = front - 11,
		portal = entrance + 10;
	const stair = entrance + 21,
		stairWidth = 5.8;
	const rise = 30 * riser,
		run = (30 - 1) * tread;
	const hallX = side + 21,
		hallZ = lip - 24;
	const shore = front + crossing;
	const route: V[] = [
		[entrance, 0, shore],
		[entrance, 0, turn],
		[stair, 0, turn],
		[stair, 0, lip + run],
		[stair, rise, lip],
		[stair, rise, lip - 7],
		[hallX, rise, lip - 7],
		[hallX, rise, hallZ + 11],
	];
	const district = precincts({
		front,
		back,
		left,
		right,
		entrance,
		shore,
		streetLength,
	});
	const distance = distanceOf(route);
	return {
		kind: "edo" as const,
		district,
		keepZ,
		distance,
		style,
		side,
		lip,
		east,
		left,
		right,
		front,
		back,
		entrance,
		turn,
		portal,
		stair,
		stairWidth,
		rise,
		run,
		hallX,
		hallZ,
		shore,
		route,
		watch: style === "edo" ? 3 : 2,
		water: -5.6,
	} as const;
}
export type Site = ReturnType<typeof castleLayout>;
export type Court = Extract<Site, { kind: "edo" }>;

/** Walk a measured distance along the same centrelines as the paving.
 * The stair nosings lie on the single sloping camera path. */
export function onApproach(route: readonly V[], distance: number): V {
	for (let i = 1; i < route.length; i++) {
		const a = route[i - 1]!,
			b = route[i]!;
		const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		if (distance <= length) {
			const t = Math.max(0, distance) / length;
			return [
				a[0] + (b[0] - a[0]) * t,
				a[1] + (b[1] - a[1]) * t,
				a[2] + (b[2] - a[2]) * t,
			];
		}
		distance -= length;
	}
	return route.at(-1)!;
}
