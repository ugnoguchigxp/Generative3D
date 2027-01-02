import { line, rounds, spun, swept } from "../algorithms/solid";
import { heap } from "./kit/heap";
import { thing } from "./kit/thing";

export const cauldron = thing({
	means:
		"A heavy round metal cauldron with loop handles, standing on its flat base, for a feast",
	values: {
		wide: {
			means: "diameter of the belly without the handles",
			usual: 0.68,
			least: 0.36,
			most: 1.05,
		},
		metal: {
			means: "what the vessel is made of",
			usual: "iron",
			of: ["iron", "copper", "brass"],
		},
	},
	make({ wide, metal }) {
		const h = heap();
		const r = wide / 2;
		const shell = h.of(metal);
		const sides = 24;
		// Successive rings from the floor to the thick lip, back along the inside.
		const inside = [
			[0.48, 0.06],
			[0.79, 0.24],
			[0.94, 0.5],
			[0.95, 0.72],
			[0.83, 1.03],
		].map(([x, y]) => [x! * r, y! * r] as const);
		spun(
			shell,
			rounds(
				[
					[0, 0],
					[0.5 * r, 0, 0.04 * r],
					[0.84 * r, 0.21 * r, 0.12 * r],
					[r, 0.5 * r, 0.12 * r],
					[r, 0.73 * r, 0.08 * r],
					[0.9 * r, 1.02 * r],
					[0.93 * r, 1.07 * r, 0.02 * r],
					[0.92 * r, 1.11 * r, 0.02 * r],
					[0.84 * r, 1.11 * r, 0.02 * r],
					...inside.toReversed(),
					[0, 0.06 * r],
				],
				2,
			),
			sides,
		);
		for (const s of [-1, 1]) {
			const x = s * r;
			swept(
				h.of("black-steel"),
				line([
					[x * 0.895, 0.82 * r, 0.23 * r],
					[x * 1.12, 0.91 * r, 0.24 * r],
					[x * 1.17, 0.94 * r, 0],
					[x * 1.12, 0.91 * r, -0.24 * r],
					[x * 0.895, 0.82 * r, -0.23 * r],
				]),
				[0.06 * r, 0.06 * r],
				{ sides: 6, rows: 9 },
			);
		}
		return { parts: h.parts(), fills: { inside, stuff: "tea" } };
	},
});
