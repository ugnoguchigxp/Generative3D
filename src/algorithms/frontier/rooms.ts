/**
 * What one sees from the street through the windows and the door of a house: one room, as deep as one can make anything out in
 * it, and in it what whoever has the house needs for a living. It is drawn by itself, in the light that a room has.
 */
import {
	type Built,
	built,
	type Frame,
	frame,
	joined,
	type Of,
	quad,
} from "../house/pieces";
import type { Hole } from "../house/openings";
import type { V } from "../vector";
import { type Room, curtains, blind, DEEP, HIGH } from "./furniture";
import { type Chance, pick } from "./goods";
import type { TradeName } from "./trades";
import { fittings } from "./fittings";

/** How fast it gets dark in a room, in metres from the street; and how much light there still is at its end. */
const [FADES, LEAST] = [2.6, 0.2] as const;
/** Puts what was built in a room among the rest: `lit`, its lamp burns when it gets dark. */
function indoors(
	into: Built,
	f: Frame,
	own: Built,
	lit: boolean,
	near = (z: number) => LEAST + (0.92 - LEAST) * Math.exp(z / FADES),
) {
	const { position, look } = own;
	for (let i = 0; i < position.length; i += 3) {
		const much = near(Math.min(0, position[i + 2]!));
		// (Under the ceiling and in its corners there is less.)
		const up = 1 - 0.35 * Math.max(0, position[i + 1]! / HIGH - 0.6);
		look[i + 2] = (lit ? 128 : 0) + Math.round(127 * Math.min(1, much * up));
	}
	joined(into, f, own);
}

/** Floor, walls and ceiling, seen from within. */
function shell(out: Built, f: Frame, half: number, wall: Of, deep = DEEP) {
	const [l, r, z] = [-half + 0.05, half - 0.05, -deep];
	quad(
		out,
		f,
		[
			[l, 0, z],
			[r, 0, z],
			[r, HIGH, z],
			[l, HIGH, z],
		],
		wall,
	);
	quad(
		out,
		f,
		[
			[l, 0, 0],
			[l, 0, z],
			[l, HIGH, z],
			[l, HIGH, 0],
		],
		wall,
	);
	quad(
		out,
		f,
		[
			[r, 0, z],
			[r, 0, 0],
			[r, HIGH, 0],
			[r, HIGH, z],
		],
		wall,
	);
	quad(
		out,
		f,
		[
			[l, 0.002, 0],
			[r, 0.002, 0],
			[r, 0.002, z],
			[l, 0.002, z],
		],
		{ stuff: "old-boards", tint: [0.42, 0.31, 0.22], seed: 5 },
	);
	quad(
		out,
		f,
		[
			[l, HIGH, z],
			[r, HIGH, z],
			[r, HIGH, 0],
			[l, HIGH, 0],
		],
		{ stuff: "old-boards", tint: [0.47, 0.39, 0.3], seed: 9 },
	);
}
/** The room of a house on the ground floor. */
export function roomBehind(
	into: Built,
	f: Frame,
	trade: TradeName,
	own: Omit<Room, "out" | "f">,
) {
	const out = built();
	const at = frame([0, 0, 0]);
	const { half } = own;
	const barn = trade === "smithy" || trade === "livery";
	const wall: Of = barn
		? { stuff: "old-boards", tint: [0.38, 0.31, 0.24], seed: 11 }
		: trade === "bank" || trade === "hotel" || trade === "barber"
			? {
					stuff: "plaster",
					tint: trade === "hotel" ? [0.5, 0.42, 0.34] : [0.56, 0.52, 0.43],
					seed: 12,
				}
			: { stuff: "old-siding", tint: [0.52, 0.45, 0.35], seed: 60 };
	shell(out, at, half, wall);
	// (They go no nearer to its sides than there is wall.)
	fittings[trade]({ ...own, out, f: at });
	indoors(into, f, out, true);
}
/** Behind a window of an upper floor: its curtains or its blind, and the dark of the room. */
export function behindWindow(
	into: Built,
	f: Frame,
	hole: Hole,
	chance: Chance,
) {
	const out = built();
	const at = frame([0, 0, 0]);
	const { x, y, wide, high } = hole;
	const [l, r, z] = [x - wide / 2 - 0.12, x + wide / 2 + 0.12, -0.75];
	const wall: Of = { stuff: "plaster", tint: [0.5, 0.45, 0.37], seed: 14 };
	for (const four of [
		[
			[l, y - 0.1, z],
			[r, y - 0.1, z],
			[r, y + high + 0.1, z],
			[l, y + high + 0.1, z],
		],
		[
			[l, y - 0.1, 0],
			[l, y - 0.1, z],
			[l, y + high + 0.1, z],
			[l, y + high + 0.1, 0],
		],
		[
			[r, y - 0.1, z],
			[r, y - 0.1, 0],
			[r, y + high + 0.1, 0],
			[r, y + high + 0.1, z],
		],
	] as const satisfies readonly (readonly [V, V, V, V])[])
		quad(out, at, four, wall);
	const tint = pick(
		[
			[0.64, 0.6, 0.5],
			[0.52, 0.38, 0.31],
			[0.42, 0.45, 0.38],
			[0.62, 0.52, 0.36],
		] as const,
		chance,
	);
	const room = { out, f: at, half: 1, shows: [], words: "", chance };
	if (chance() < 0.35)
		blind(room, { x, y, wide }, 0.3 + 0.4 * chance(), tint, high);
	else curtains(out, at, { x, y, wide, high }, tint, 0.18 + 0.12 * chance());
	indoors(into, f, out, chance() < 0.45, (z) => Math.max(0.16, 0.7 + z * 0.9));
}
