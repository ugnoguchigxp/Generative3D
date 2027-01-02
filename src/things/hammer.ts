import {
	bent,
	block,
	meshOf,
	line,
	swept,
	post,
	rounds,
	solid,
	spun,
	type V,
} from "../algorithms/solid";
import { thing } from "./kit/thing";
import { ferrule, stave } from "./kit/northern";
import { woods } from "./kit/woods";

/** How thick its handle is. */
const HANDLE = 0.032;

export const hammer = thing({
	means:
		"A large hammer for both hands: of iron for a smith or a god of thunder, a wooden mallet, or a golden one that grants wishes",
	values: {
		long: {
			means: "how long all of it is, from the end of its handle",
			usual: 0.55,
			least: 0.32,
			most: 1,
		},
		head: {
			means: "how long its head is, from face to face",
			usual: 0.2,
			least: 0.095,
			most: 0.24,
		},
		shape: {
			means: "what its head is like",
			usual: "square",
			of: ["square", "round", "mjolnir"],
		},
		stuff: {
			means: "what its head is of",
			usual: "iron",
			of: ["iron", "oak", "gold"],
		},
		wood: { means: "what wood its handle is of", usual: "walnut", of: woods },
	},
	make({ long, head, shape, stuff, wood }) {
		const half = head / 2;
		const thick = head * 0.58;
		const r = thick / 2;
		// (Its head is to the left of whoever stands before it, and the end of its handle to their right.)
		const at = r - long / 2;
		const own = solid();
		if (shape === "square" || shape === "mjolnir") {
			block(own, [at - r, 0, -half], [at + r, thick, half], thick * 0.11);
		} else {
			// (Turned as on a wheel, and laid on its side.)
			const rim = r * 0.92;
			spun(
				own,
				rounds([
					[0, -half],
					[rim, -half, 0.006],
					[r, -half * 0.72, 0.01],
					[r, half * 0.72, 0.01],
					[rim, half, 0.006],
					[0, half],
				]),
				28,
			);
			bent(own, ([x, y, z]): V => [at + x, r - z, y]);
		}
		// Its handle goes through the head, and the end of it lies on the ground.
		const end = long / 2;
		// Allow for the raised wire at the end when the head is small.
		const rest = HANDLE / 2 + (shape === "mjolnir" ? 0.0015 : 0);
		const slope = (r - rest) / (at - end);
		const up = (x: number) => rest + slope * (x - end);
		const shaft = solid();
		const out = at - r - 0.012;
		post(shaft, [end, up(end), 0], [out, up(out), 0], [HANDLE, HANDLE], {
			sides: 14,
			bevel: 0.004,
		});
		// On short handles the two hands shift towards the end, clear of the head.
		const ornaments = () => {
			const gold = solid();
			const strap = solid();
			// Collars at the striking faces and matching staves on the two cheeks.
			stave(
				gold,
				(u, v) => [at + v * r * 0.52, r * 1.99, u * half * 0.58],
				thick * 0.048,
			);
			for (const side of [-1, 1]) {
				stave(
					gold,
					(u, v) => [at + side * r * 0.994, r + v * r * 0.52, u * half * 0.58],
					thick * 0.048,
				);
				const edge = side * half * 0.73;
				block(
					gold,
					[at - r * 1.017, 0.0002, edge - head * 0.028],
					[at + r * 1.017, thick * 1.008, edge + head * 0.028],
					thick * 0.018,
				);
			}
			const cuff = end - 0.026;
			const first = gold.position.length / 3;
			ferrule(gold, [cuff, 0, 0], 0.035, HANDLE + 0.001);
			bent(gold, ([x, y, z]) => [x, up(x) + y, z], first);
			swept(
				strap,
				line([
					[cuff, up(cuff), 0.014],
					[cuff + 0.019, 0.01, 0.045],
					[cuff + 0.06, 0.0045, 0.051],
					[cuff + 0.087, 0.0045, 0.031],
					[cuff + 0.072, 0.006, 0.005],
					[end - 0.004, up(end), 0.008],
				]),
				[0.006, 0.008],
				{ rows: 18, sides: 6 },
			);
			return [
				{ name: "binding", stuff: "gold", shape: meshOf(gold) },
				{ name: "loop", stuff: "brown-leather", shape: meshOf(strap) },
			] as const;
		};
		const near = Math.max(-0.1, at + r + 0.045);
		const far = Math.max(-near, near + 0.09);
		const held = (x: number) =>
			({
				palm: [x, up(x) + HANDLE / 2, 0],
				into: [0, -1, 0],
				about: HANDLE,
			}) as const;
		return {
			parts: [
				{ name: "head", stuff, shape: meshOf(own) },
				{ name: "handle", stuff: wood, shape: meshOf(shaft) },
				...(shape === "mjolnir" ? ornaments() : []),
			],
			// (One hand has it near the end of its handle, as far from the head as it can still be swung.)
			grips: {
				one: { ...held(end - Math.min(0.11, long * 0.2)), hangs: true },
				both: { left: held(far), right: held(near) },
			},
			uses: { swing: { at: [at, r, -half] } },
		};
	},
});
