import {
	bent,
	block,
	meshOf,
	type Side,
	type Solid,
	solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { alike, thing, type Part } from "./kit/thing";

/** How thick paper is drawn, and how far what is on it stands out: enough to be seen from across a room. */
const SHEET = 0.0016;
const INK = 0.0007;
/** What is written shows through, on the back: whoever reads it holds that out to all others. */
const THROUGH = 0.0004;

export const letter = thing({
	means:
		"A sheet of paper with writing on it, once folded: a letter, a note, a cheque, a map or a page",
	values: {
		wide: {
			means: "how wide it is: 0.2 for a letter, 0.18 for a cheque",
			usual: 0.21,
			least: 0.12,
			most: 0.5,
		},
		deep: {
			means: "how long it is from its head to its foot",
			usual: 0.29,
			least: 0.07,
			most: 0.5,
		},
		says: {
			means:
				"what is to be seen on it, not to be read: lines of writing, a few large words, lines that go from its head to its foot as in old Japan (columns), a map, or nothing",
			usual: "lines",
			of: ["lines", "words", "columns", "map", "nothing"],
		},
		stuff: {
			means: "what paper it is of: white, old or brown",
			usual: "paper",
			of: ["paper", "pages", "kraft"],
		},
	},
	make({ wide, deep, says, stuff }, chance) {
		const x = wide / 2;
		const rim = Math.min(wide, deep) * 0.1;
		const [page, ink, back] = [solid(), solid(), solid()];
		/** It was folded in three, and does not lie quite flat any more: both ends stand up a little. */
		const rise = Math.min(0.035, deep * 0.16);
		const leaf = deep / 3;
		const thirds = [-1, 0, 1].map((k) => ({
			from: leaf * (k - 0.5),
			to: leaf * (k + 0.5),
			up: (along: number) => (k ? (rise * (along * k - leaf / 2)) / leaf : 0),
		}));
		/** A board on one of the thirds, which goes up as that does. */
		const laid = (
			out: Solid,
			{ up }: (typeof thirds)[number],
			from: V,
			to: V,
			hidden: readonly Side[],
		) => {
			const first = out.position.length / 3;
			block(out, from, to, 0, hidden);
			bent(out, ([a, b, c]) => [a, b + up(c), c], first);
		};
		for (const [i, third] of thirds.entries())
			laid(
				page,
				third,
				[-x, THROUGH, third.from],
				[x, THROUGH + SHEET, third.to],
				[...(i ? (["-z"] as const) : []), ...(i < 2 ? (["+z"] as const) : [])],
			);
		const face = THROUGH + SHEET;
		const mark = (x0: number, z0: number, x1: number, z1: number) => {
			// (Cut where the page is folded: or it would go under it there.)
			for (const third of thirds) {
				const [from, to] = [Math.max(z0, third.from), Math.min(z1, third.to)];
				if (to - from <= 1e-5) continue;
				laid(ink, third, [x0, face, from], [x1, face + INK, to], ["-y"]);
				laid(
					back,
					third,
					[x0, 0, from],
					[x1, THROUGH, to],
					["+y", "-x", "+x", "-z", "+z"],
				);
			}
		};
		const down = says === "columns";
		const inner = (down ? deep : wide) - rim * 2;
		if (says === "lines" || says === "words" || down) {
			const across = down ? wide : deep;
			const step = says === "words" ? Math.min(0.06, deep * 0.36) : 0.021;
			const many = Math.max(1, Math.floor((across - rim * 2) / step));
			const thick = step * (says === "words" ? 0.3 : 0.24);
			const [head, foot] = [-inner / 2, across / 2];
			for (let k = 0; k < many; k++) {
				const row = -foot + rim + step * (k + 0.5);
				// (Of words, some with room between; the last line ends early.)
				const end = head + inner * (k === many - 1 ? 0.55 : 0.97);
				let from = head;
				while (from < end - thick) {
					const long = Math.min(
						end - from,
						inner * (0.12 + 0.2 * chance()) + thick,
					);
					// (The first of those that go down is the one on the right.)
					if (down) mark(-row - thick / 2, from, -row + thick / 2, from + long);
					else mark(from, row - thick / 2, from + long, row + thick / 2);
					from += long + thick * 1.6;
				}
			}
		} else if (says === "map") {
			// A way in a few turns to a cross.
			const line = Math.min(wide, deep) * 0.022;
			const way = [
				[-0.36, 0.38],
				[-0.36, 0.1],
				[0.02, 0.1],
				[0.02, -0.2],
				[0.28, -0.2],
			].map(([a, b]) => [a! * wide, b! * deep] as const);
			for (const [i, [a, b]] of way.entries()) {
				const next = way[i + 1];
				if (!next) break;
				mark(
					Math.min(a, next[0]) - line / 2,
					Math.min(b, next[1]) - line / 2,
					Math.max(a, next[0]) + line / 2,
					Math.max(b, next[1]) + line / 2,
				);
			}
			const [cx, cz] = way.at(-1)!;
			const arm = line * 3;
			mark(cx - arm, cz - line / 2, cx + arm, cz + line / 2);
			mark(cx - line / 2, cz - arm, cx + line / 2, cz + arm);
		}
		const parts: Part[] = [];
		for (const [name, of, box] of [
			["page", stuff, page],
			["writing", "print-dark", ink],
			// (Nothing shows through brown paper.)
			["through", "print", stuff === "kraft" ? solid() : back],
		] as const)
			if (box.index.length) parts.push({ name, stuff: of, shape: meshOf(box) });
		return {
			parts,
			grips: {
				both: {
					...alike({ palm: [x - 0.012, 0, 0], into: [0, 1, 0] }),
					tilt: 1,
				},
			},
			uses: { show: { at: [0, face, 0] } },
		};
	},
});
