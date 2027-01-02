import { line, meshOf, plate, post, solid, swept } from "../algorithms/solid";
import { gently, mix, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";
import { woods } from "./kit/woods";

/** How thick its shaft is there where a hand has it, and how far along it that is from its lower end. */
const SHAFT = 0.0255;
const HELD = 0.4;
/** How long its head is with its socket, half as wide as it is at its widest, and how thick. */
const HEAD = 0.26;
const LEAF = 0.026;
const THICK = 0.008;
/** How high its middle is as it lies on its spike, the thickest that there is of it. */
const LIES = 0.0143;

export const spear = thing({
	means:
		"A spear to thrust with: a long shaft of wood with a head like a leaf, and a spike at its other end",
	values: {
		long: {
			means: "how long all of it is",
			usual: 2.05,
			least: 1.6,
			most: 2.4,
		},
		metal: {
			means: "what its head and its spike are of",
			usual: "iron",
			of: ["iron", "brass"],
		},
		wood: { means: "what wood its shaft is of", usual: "beech", of: woods },
	},
	make({ long, metal, wood }) {
		// (Built along x with its head at +x, and turned half round then: see below.)
		const half = long / 2;
		const y = LIES;
		const from = half - HEAD;
		const [shaft, head] = [solid(), solid()];
		const thick = (t: number) => SHAFT * mix(1, 0.78, gently((t - 0.5) / 0.5));
		swept(
			shaft,
			line([
				[-half + 0.08, y, 0],
				[from + 0.05, y, 0],
			]),
			[thick, thick],
			{ rows: 6, sides: 10, even: 1 },
		);
		// (Its socket, its leaf, a rib along the leaf, and the spike below.)
		post(head, [from, y, 0], [from + 0.09, y, 0], [0.028, 0.016], {
			sides: 10,
		});
		plate(
			head,
			[
				[from + 0.07, -0.006],
				[from + 0.115, -LEAF],
				[from + 0.16, -LEAF * 0.86],
				[half, 0],
				[from + 0.16, LEAF * 0.86],
				[from + 0.115, LEAF],
				[from + 0.07, 0.006],
			],
			"y",
			[y - THICK / 2, y + THICK / 2],
		);
		post(head, [from + 0.08, y, 0], [half - 0.02, y, 0], [0.015, 0.004], {
			sides: 6,
		});
		post(head, [-half + 0.1, y, 0], [-half, y, 0], [0.029, 0.006], {
			sides: 8,
		});
		// (As of a blade: the end that is used is to the left of whoever stands before it, and so on the thumb's side.)
		const round = ([x, y, z]: V): V => [-x, y, -z];
		const turned = (list: Float32Array) =>
			list.map((it, i) => (i % 3 === 1 ? it : -it));
		const point = { at: round([half, y, 0]) };
		return {
			parts: [
				{ name: "shaft", stuff: wood, shape: meshOf(shaft) },
				{ name: "head", stuff: metal, shape: meshOf(head) },
			].map(({ shape, ...part }) => ({
				...part,
				shape: {
					...shape,
					position: turned(shape.position),
					normal: turned(shape.normal),
				},
			})),
			grips: {
				one: {
					palm: round([-half + HELD * long, y + SHAFT / 2, 0]),
					into: [0, -1, 0],
					about: SHAFT,
					// (Not "low": so long a head would go into the ground.)
					hangs: true,
				},
			},
			uses: { ready: point, slash: point },
		};
	},
});
