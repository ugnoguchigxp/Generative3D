/** The boats that lie in the city: the ones that all stages share (../../things/boat.ts), put into its own stuffs and light. */
import type { Berth } from "../../algorithms/atlantis/harbour";
import {
	type Built,
	built,
	frame,
	joined,
	type Of,
} from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import type { V } from "../../algorithms/vector";
import type { StuffName } from "../../parts/household/kinds";
import { boat } from "../../things/boat";

/** What each of its stuffs is here. */
const known: Partial<Record<StuffName, Of>> = {
	"white-paint": { stuff: "timber", tint: [0.63, 0.59, 0.5], seed: 4 },
	"paint-blue": { stuff: "timber", tint: [0.29, 0.38, 0.42], seed: 7 },
	"clay-red": { stuff: "timber", tint: [0.5, 0.33, 0.27], seed: 2 },
	oak: { stuff: "timber", tint: [0.46, 0.36, 0.255], seed: 11 },
	"oak-in": { stuff: "timber", tint: [0.43, 0.335, 0.235], seed: 12 },
	beech: { stuff: "timber", tint: [0.58, 0.48, 0.35], seed: 3 },
	canvas: { stuff: "cloth", tint: [0.7, 0.655, 0.55] },
	iron: { stuff: "iron", tint: [0.5, 0.405, 0.265] },
};
const other: Of = { stuff: "timber", tint: [0.3, 0.24, 0.18], seed: 5 };

/** One boat, its middle at the origin and its bow to +z, the water at y = 0. */
function made(kind: Berth["kind"], paint: Berth["paint"], seed: number): Built {
	const out = built();
	const { parts, draught = 0 } = boat({ kind, paint }, seed);
	for (const { stuff, shape } of parts) {
		const { stuff: own, tint, seed: mark = 0 } = known[stuff] ?? other;
		const first = out.position.length / 3;
		const { position, normal, index } = shape;
		for (let i = 0; i < position.length; i += 3) {
			const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!];
			out.position.push(x, y - draught, z);
			out.normal.push(normal[i]!, normal[i + 1]!, normal[i + 2]!);
			// (Its grain runs along the boat.)
			out.grain.push(z, x + y);
			out.tint.push(...tint);
			out.look.push(stuffs.indexOf(own), mark, 255);
		}
		for (const i of index) out.index.push(first + i);
	}
	return out;
}
/** All of them, where they lie. */
export function boatsAt(
	berths: readonly Berth[],
	sea: number,
	seed: number,
): Built {
	const out = built();
	const stock = new Map<string, Built>();
	for (const { kind, paint, x, z, turn, up, tip } of berths) {
		const name = `${kind} ${paint}`;
		let own = stock.get(name);
		if (!own) stock.set(name, (own = made(kind, paint, seed)));
		const f = frame([x, sea + up, z], turn);
		// (On a slope its bow lies lower.)
		const [c, s] = [Math.cos(tip), Math.sin(tip)];
		const lean = (a: V, b: V, by: number, to: number): V => [
			a[0] * by + b[0] * to,
			a[1] * by + b[1] * to,
			a[2] * by + b[2] * to,
		];
		joined(
			out,
			{ ...f, y: lean(f.y, f.z, c, s), z: lean(f.z, f.y, c, -s) },
			own,
		);
	}
	return out;
}
