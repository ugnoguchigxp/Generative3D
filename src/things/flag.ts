import {
	meshOf,
	post,
	rounds,
	solid,
	type Solid,
	spun,
} from "../algorithms/solid";
import { cross, sub, unit, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";

const THIN = 0.0008;

/** Cloth from the pole out: `low` and `high` say where its lower and upper edges are, so far along it. */
function cloth(
	out: Solid,
	[rows, across]: readonly [number, number],
	at: (u: number, v: number) => V,
) {
	const h = 1e-3;
	for (const side of [1, -1] as const) {
		const first = out.position.length / 3;
		for (let i = 0; i <= rows; i++)
			for (let k = 0; k <= across; k++) {
				const [u, v] = [i / rows, k / across];
				const [p, q] = [Math.min(1 - h, u), Math.min(1 - h, v)];
				const look = unit(
					cross(sub(at(p + h, v), at(p, v)), sub(at(u, q + h), at(u, q))),
				);
				const rim = i % rows && k % across ? THIN / 2 : 0;
				out.position.push(...at(u, v).map((x, n) => x + look[n]! * rim * side));
				out.normal.push(...look.map((x) => x * side));
			}
		for (let i = 0; i < rows; i++)
			for (let k = 0; k < across; k++) {
				const a = first + i * (across + 1) + k;
				const [b, c, d] = [a + 1, a + across + 1, a + across + 2];
				for (const [p, q, r] of [
					[a, c, d],
					[a, d, b],
				] as const)
					if (side > 0) out.index.push(p, q, r);
					else out.index.push(p, r, q);
			}
	}
}

export const flag = thing({
	means:
		"A small flag on a foot, that marks a place on a table, a map or a scale",
	values: {
		high: { means: "how high it is", usual: 0.3, least: 0.08, most: 1.2 },
		wide: {
			means: "how far its cloth goes from the pole, as a share of its height",
			usual: 0.52,
			least: 0.25,
			most: 0.9,
		},
		like: {
			means: "what shape its cloth has",
			usual: "square",
			of: ["square", "pennant"],
		},
		waves: {
			means: "how much its cloth waves: 0 as if of tin",
			usual: 0.5,
			least: 0,
			most: 1,
		},
		stuff: {
			means: "what its cloth is of",
			usual: "sign-red",
			of: ["sign-red", "linen", "sign-yellow", "paint-blue", "paint-green"],
		},
		pole: {
			means: "what its pole and its foot are of",
			usual: "brass",
			of: ["brass", "oak", "black-steel"],
		},
	},
	make({ high, wide, like, waves, stuff, pole }) {
		const [stand, sheet] = [solid(), solid()];
		const thick = Math.max(0.0028, high * 0.016);
		const foot = high * 0.13;
		spun(
			stand,
			rounds([
				[0, 0],
				[foot, 0, 0.001],
				[foot, high * 0.022, high * 0.006],
				[foot * 0.3, high * 0.045, high * 0.008],
				[0, high * 0.046],
			]),
			20,
		);
		post(stand, [0, high * 0.03, 0], [0, high * 0.985, 0], [thick, thick], {
			sides: 8,
			bevel: 0,
		});
		const knob = thick * 0.95;
		spun(
			stand,
			rounds([
				[0, high - knob * 2],
				[knob, high - knob, knob * 0.7],
				[0, high],
			]),
			10,
		);
		const [top, tall, long] = [high * 0.94, high * 0.36, high * wide];
		cloth(sheet, [14, 5], (u, v) => {
			const taper = like === "pennant" ? 1 - 0.94 * u : 1;
			const y = top - tall / 2 + tall * (v - 0.5) * taper;
			const wave =
				waves *
				high *
				0.045 *
				Math.sin(u * 7.5 + v * 0.6) *
				Math.min(1, u * 2.4);
			return [thick * 0.3 + long * u, y - 0.03 * long * waves * u * u, wave];
		});
		return {
			parts: [
				{ name: "stand", stuff: pole, shape: meshOf(stand) },
				{ name: "cloth", stuff, shape: meshOf(sheet) },
			],
			grips: {
				one: {
					palm: [0, high * 0.3, thick / 2],
					into: [0, 0, -1],
					along: [1, 0, 0],
					about: thick,
				},
			},
		};
	},
});
