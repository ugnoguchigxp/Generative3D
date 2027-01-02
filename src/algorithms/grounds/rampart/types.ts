import type { P, Side } from "../../castle/ground";
import type { Land } from "../../castle/values";
import type { Field } from "../../field";
import type { Interval } from "./sections";
import { city } from "../han-market/city";

/** Widths here are half widths. All lengths and elevations are in metres. */
const earth = { height: 6.54, foot: 2.9, crest: 2.9 };
export const styles = {
	han: { height: city.height, foot: city.foot, crest: city.crest },
	tang: earth,
	song: earth,
	yuan: earth,
	ming: { ...earth, height: 9 },
	"great-wall": { height: 6.8, foot: 3.35, crest: 2.48 },
	stone: { height: 7, foot: 2, crest: 1.65 },
	timber: { height: 3.4, foot: 1.5, crest: 1.5 },
	japanese: { height: 5, foot: 4.15, crest: 2 },
};
/** Half dimensions of the enemy tower and the opening through it. */
export const enemyTower = {
	radius: 4.2,
	halfDepth: 3.85,
	door: 1.26,
	wall: 0.62,
};
export type Style = keyof typeof styles;
export type Path =
	| { kind: "line"; points: readonly P[]; closed?: boolean }
	| { kind: "enclose"; centre: P; width: number; depth: number }
	| { kind: "ridge"; from: P; to: P; via?: readonly P[] };
export type GateSite = { at: P; width?: number; kind?: "road" | "water" };
export type Crossing = {
	from: P;
	to: P;
	width?: number;
	kind?: "road" | "water";
};
export type Height = (x: number, z: number) => number;
export type Options = {
	style: Style;
	path: Path;
	land?: Land | Field | Height;
	water?: number;
	blocked?: (x: number, z: number) => boolean;
	/** As seen walking from the first point to the last. */
	outside?: "left" | "right";
	height?: number;
	towerSpacing?: number;
	gates?: readonly GateSite[];
	towers?: readonly P[];
	crossings?: readonly Crossing[];
	/** Include a stair from ground level to the wall walk. */
	walk?: boolean;
};
export type Fault = { section: number; at: P; reason: string };
export type Site = {
	ground: Height;
	water: number;
	blocked: (x: number, z: number) => boolean;
	told: string[];
	faults: Fault[];
};
export type Fixture = {
	section: number;
	at: P;
	along: number;
	turn: number;
	level: number;
	fixed: boolean;
};
export type Gate = Fixture & {
	kind: "water" | "road";
	width: number;
	sill: number;
	grade: number;
	crossfall: number;
	clear: number;
};
export type Tower = Fixture & {
	corner: boolean;
	radius: number;
	halfDepth: number;
};
/** One cross section, shared across a corner. 'across' is offset per metre
 * of width at the mitre. Elsewhere it is the normal to the centre line. */
export type Cut = { at: P; across: P; base: number };
export type Span = { a: Cut; b: Cut; low: number; high: number; gate?: Gate };
export type Flight = Interval & { level: number; base: number };
export type Access = {
	section: number;
	at: P;
	along: number;
	turn: number;
	width: number;
	flights: Flight[];
};
export type Wall = Side & {
	start: number;
	first: P;
	last: P;
	spans: Span[];
};
export type Plan = Site & {
	seed: number;
	options: Options;
	points: readonly P[];
	closed: boolean;
	sections: Wall[];
	gates: Gate[];
	towers: Tower[];
	access: Access[];
	height: number;
	foot: number;
	crest: number;
	length: number;
	floor: (
		x: number,
		z: number,
		route?: "top" | "gate" | "access",
	) => number | undefined;
};
