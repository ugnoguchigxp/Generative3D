import type { Body, Detail, Movement, Paint, Profile, Unit } from "./kit";
import type { V } from "../vector";
import type { presets } from "./presets";
import type { Spacecraft } from "./spacecraft";

export type Part = {
	id: string;
	of:
		| "stage"
		| "fairing"
		| "nose"
		| "side-booster"
		| "external-tank"
		| "winged-orbiter"
		| "ship"
		| "probe"
		| Spacecraft
		| "kick"
		| "tower"
		| "capsule"
		| "pencil"
		| "stick"
		| "experimental"
		| "exhibit"
		| "asset";
	at?: readonly [part: string, socket: string];
	parent?: string | null;
	shift?: V;
	gap?: number;
	yaw?: number;
	motion?: Movement;
	diameter?: number;
	height?: number;
	color?: Paint;
	wear?: number;
	mark?: string;
	// Radius and height, from the exposed bottom to the top.
	profile?: Profile;
	engines?: number;
	bell?: number;
	recess?: number;
	straight?: number;
	thickness?: number;
	style?:
		| "foam"
		| "falcon"
		| "heavy"
		| "solid"
		| "saturn"
		| "truss"
		| "striped"
		| "wrapped"
		| "short";
	grids?: number;
	mounts?: Record<string, { point: V; yaw: number }>;
	source?: string;
};
export type RocketName = keyof typeof presets;
export type Values = (
	| { preset: RocketName }
	| {
			preset: "custom";
			parts: readonly Part[];
			assets?: Readonly<Record<string, Body>>;
	  }
) & { detail?: Detail };
export type Bounds = { min: V; max: V };
export type Rocket = {
	name: string;
	units: Unit[];
	bounds: Bounds;
	detail: Detail;
};
