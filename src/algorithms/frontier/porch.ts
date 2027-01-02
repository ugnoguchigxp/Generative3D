/** What stands before a front on the boards that one walks on: posts with a roof, a balcony, or both. */
import {
	bar,
	board,
	type Built,
	type Frame,
	type Of,
	quad,
} from "../house/pieces";
import { repeated } from "../split";
import { GROUND, type Looks } from "./front";
import type { PorchKind } from "./trades";

/** So high is the beam that a roof on posts lies on: the door's upper edge is under it. */
const BEAM = 2.62;
/** From the edge of the boards back to the middle of the posts. */
export const IN = 0.16;
/** How high the lower edge of its beam is, over the boards. */
export const ceilingOf = (kind: PorchKind) =>
	kind === "shed" ? BEAM : GROUND + 0.02 - 0.24 - 0.17;

/** The upper side of a roof on posts at the wall; and how high it is at its front edge, which is `OVER` further out than the boards. */
const HIGH = 3.4;
const OVER = 0.18;
export const roofEdge = (walk: number) =>
	BEAM + 0.17 - ((HIGH - BEAM - 0.17) * OVER) / walk;

/** Where its posts are along the front: an even number, so that there is none before the door. */
export function postsOf(wide: number) {
	const many = 2 * Math.max(1, Math.round((wide / 2.7 + 1) / 2));
	const from = -wide / 2 + 0.1;
	return Array.from(
		{ length: many },
		(_, i) => from + ((wide - 0.2) * i) / (many - 1),
	);
}

/** Up to which height it hides the wall behind it, as seen from the middle of the street. */
export function hiddenBy(kind: PorchKind, walk: number) {
	const [eye, off] = [1.5, 12];
	const behind = (high: number) => eye + ((high - eye) * off) / (off - walk);
	return kind === "none"
		? 0
		: kind === "shed"
			? Math.max(3.42, behind(BEAM + 0.2))
			: kind === "balcony"
				? behind(GROUND + 1.05)
				: behind(GROUND + 2.62);
}

export function porch(
	out: Built,
	f: Frame,
	{
		kind,
		half,
		walk,
		looks: { trim, rough },
		covers,
		ends,
		crossed,
	}: {
		kind: Exclude<PorchKind, "none">;
		half: number;
		walk: number;
		looks: Looks;
		/** What its roof is covered with. */
		covers: Of;
		/** On which sides one sees its end. */
		ends: { left: boolean; right: boolean };
		/** The rail of its balcony has crosses in it, and no balusters. */
		crossed: boolean;
	},
) {
	const z = walk - IN;
	const posts = postsOf(2 * half);
	const upright = (x: number, low: number, high: number, plain = false) => {
		board(
			out,
			f,
			[x - 0.065, low, z - 0.065],
			[x + 0.065, high, z + 0.065],
			trim,
			{
				but: "td",
			},
		);
		if (plain) return;
		// (With a foot, and two rings of moulding where its arms begin.)
		for (const [a, b, out_] of [
			[low, low + 0.2, 0.09],
			[high - 0.54, high - 0.5, 0.085],
			[high - 0.09, high, 0.095],
		] as const)
			board(out, f, [x - out_, a, z - out_], [x + out_, b, z + out_], trim);
	};
	/** A beam over the posts, held by two arms at each. */
	const beam = (low: number) => {
		board(out, f, [-half, low, z - 0.08], [half, low + 0.17, z + 0.08], trim);
		for (const x of posts)
			for (const side of [-1, 1])
				if (Math.abs(x + side * 0.42) < half)
					bar(
						out,
						f,
						[x, low - 0.44, z],
						[x + side * 0.42, low, z],
						0.05,
						0.08,
						trim,
						[0, 0, 1],
					);
	};
	/** A roof that leans on the wall, open underneath: one sees its rafters. */
	const lean = (low: number, high: number) => {
		const [front, over] = [walk + OVER, 0.06];
		const [a, b] = [-half - over, half + over];
		const under = low - ((high - low) * OVER) / walk;
		quad(
			out,
			f,
			[
				[a, under, front],
				[b, under, front],
				[b, high, 0],
				[a, high, 0],
			],
			covers,
		);
		quad(
			out,
			f,
			[
				[b, under - 0.035, front],
				[a, under - 0.035, front],
				[a, high - 0.035, 0],
				[b, high - 0.035, 0],
			],
			rough,
			{ open: [0.7, 0.7, 0.35, 0.35] },
		);
		board(
			out,
			f,
			[a, under - 0.13, front - 0.03],
			[b, under + 0.005, front],
			trim,
			{ but: "" },
		);
		const { many, each } = repeated(2 * half - 0.1, 0.95);
		for (let i = 0; i <= many; i++) {
			const x = -half + 0.05 + i * each;
			bar(
				out,
				f,
				[x, under - 0.07, front - 0.03],
				[x, high - 0.08, 0],
				0.05,
				0.09,
				rough,
			);
		}
		// The three-cornered ends, where one sees them.
		for (const [shown, side] of [
			[ends.left, -1],
			[ends.right, 1],
		] as const) {
			if (!shown) continue;
			const x = side * half;
			const four = [
				[x, low + 0.02, z],
				[x, low + 0.02, 0],
				[x, high - 0.02, 0],
				[x, low + 0.04, z],
			] as const;
			quad(out, f, (side > 0 ? four : four.toReversed()) as never, rough);
			quad(out, f, (side > 0 ? four.toReversed() : four) as never, rough, {
				open: [0.5, 0.5, 0.4, 0.5],
			});
		}
	};
	if (kind === "shed") {
		for (const x of posts) upright(x, 0, BEAM);
		beam(BEAM);
		lean(BEAM + 0.17, HIGH);
		return;
	}
	// The floor of the balcony is a hand's breadth under the one inside.
	const floor = GROUND + 0.02;
	const under = floor - 0.24;
	for (const x of posts) upright(x, 0, under - 0.17);
	beam(under - 0.17);
	const { many, each } = repeated(2 * half - 0.1, 0.8);
	for (let i = 0; i <= many; i++) {
		const x = -half + 0.05 + i * each;
		board(out, f, [x - 0.03, under, 0], [x + 0.03, floor - 0.05, walk], rough, {
			but: "tb",
			open: 0.7,
		});
	}
	const deck: Of = { ...rough, stuff: "old-boards" };
	board(out, f, [-half, floor - 0.05, 0], [half, floor, walk + 0.04], deck, {
		but: "b",
	});
	board(out, f, [-half, under, walk], [half, floor - 0.05, walk + 0.03], trim, {
		but: "bt",
	});
	const rail = floor + 0.96;
	const roofed = kind === "gallery";
	const second = GROUND + 2.42;
	for (const x of posts)
		upright(x, floor, roofed ? second : rail + 0.1, !roofed);
	const [low, top] = [floor + 0.1, rail - 0.03];
	board(out, f, [-half, top, z - 0.045], [half, rail + 0.03, z + 0.045], trim);
	board(out, f, [-half, low, z - 0.03], [half, low + 0.06, z + 0.03], trim);
	const thin = (x: number, at: number) =>
		board(
			out,
			f,
			[x - 0.02, low + 0.06, at - 0.02],
			[x + 0.02, top, at + 0.02],
			trim,
			{ but: "td" },
		);
	for (let k = 1; k < posts.length; k++) {
		const [a, b] = [posts[k - 1]! + 0.065, posts[k]! - 0.065];
		const { many, each } = repeated(b - a, crossed ? 0.95 : 0.17);
		for (let i = 0; i < many; i++) {
			if (!crossed) {
				if (i) thin(a + i * each, z);
				continue;
			}
			const [p, q] = [a + i * each, a + (i + 1) * each];
			for (const [from, to] of [
				[p, q],
				[q, p],
			] as const)
				bar(
					out,
					f,
					[from, low + 0.06, z],
					[to, top, z],
					0.055,
					0.035,
					trim,
					[0, 0, 1],
				);
			if (i) thin(p, z);
		}
	}
	for (const x of [-half + 0.045, half - 0.045]) {
		board(
			out,
			f,
			[x - 0.045, top, 0],
			[x + 0.045, rail + 0.03, z - 0.045],
			trim,
			{ but: "b" },
		);
		board(out, f, [x - 0.03, low, 0], [x + 0.03, low + 0.06, z - 0.03], trim, {
			but: "b",
		});
		const { many, each } = repeated(z, crossed ? 0.95 : 0.17);
		for (let i = 1; i < many; i++) thin(x, i * each);
	}
	if (!roofed) return;
	beam(second);
	lean(second + 0.17, second + 0.72);
}
