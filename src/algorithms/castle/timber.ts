/** What is built of logs and boards: a fence of trunks, a gate under a small house, a tower, and stairs up a mound. */
import { bar, board, type Frame, type P, within } from "../house/pieces";
import { gabled, lid, sidesOf, spire, type Work } from "../landmark/kit";
import { rectOf } from "../landmark/pylon";
import type { Look } from "./looks";

export function stakes(
	{ out, chance, detail }: Work,
	f: Frame,
	[x0, x1]: P,
	high: number,
	deep: number,
	beam: Look["beam"],
) {
	const each = detail > 1 ? 0.34 : 0.7;
	const many = Math.max(1, Math.round((x1 - x0) / each));
	const wide = (x1 - x0) / many;
	for (let k = 0; k < many; k++) {
		const x = x0 + wide * (k + 0.5);
		const top = high - 0.35 + chance() * 0.22;
		const half = wide * 0.47;
		const seed = Math.floor(chance() * 40);
		const of = { ...beam, seed };
		board(out, f, [x - half, -deep, -half * 2], [x + half, top, 0], of, {
			but: "tdlr",
		});
		spire(
			out,
			f,
			[
				[x - half, 0],
				[x + half, 0],
				[x + half, -half * 2],
				[x - half, -half * 2],
			],
			top,
			[x, top + 0.42, -half],
			of,
		);
	}
}
/** Trunks side by side, sharpened, along x at z = 0, with a walk of boards behind them. */
export function palisade(
	{ out, chance, detail }: Work,
	f: Frame,
	[x0, x1]: P,
	high: number,
	deep: number,
	{ beam, planks }: Look,
) {
	if (x1 - x0 < 0.4) return;
	stakes({ out, chance, detail }, f, [x0, x1], high, deep, beam);
	for (const y of [high * 0.35, high * 0.74])
		bar(out, f, [x0, y, -0.42], [x1, y, -0.42], 0.13, 0.16, beam);
	const walk = high - 1.35;
	board(out, f, [x0, walk - 0.08, -1.45], [x1, walk, -0.4], planks);
	const posts = Math.max(1, Math.round((x1 - x0) / 3));
	for (let k = 0; k <= posts; k++) {
		const x = x0 + ((x1 - x0) * k) / posts;
		bar(
			out,
			f,
			[x, -0.4, -1.36],
			[x, walk, -1.36],
			0.16,
			0.16,
			beam,
			[0, 0, 1],
		);
	}
}
/** Four posts with braces, so wide and so high, going down into the ground. */
function posts(
	{ out }: Work,
	f: Frame,
	wide: number,
	broad: number,
	high: number,
	deep: number,
	{ beam }: Look,
) {
	for (const [x, z] of rectOf([0, 0], wide - 0.3, broad - 0.3))
		bar(out, f, [x, -deep, z], [x, high, z], 0.3, 0.3, beam, [0, 0, 1]);
}
/** A room of boards under a steep roof of slips, over a place `low` up. Answers how high it goes. */
function loft(
	work: Work,
	f: Frame,
	wide: number,
	broad: number,
	low: number,
	high: number,
	look: Look,
) {
	const { out, detail } = work;
	const { beam, planks, roof } = look;
	board(
		out,
		f,
		[-wide / 2, low - 0.22, -broad / 2],
		[wide / 2, low, broad / 2],
		beam,
	);
	for (const { own, wide: w } of sidesOf(f, [0, 0], wide, broad)) {
		board(out, own, [-w / 2, low, -0.12], [w / 2, high, 0], planks, {
			but: "bd",
			laid: true,
		});
		for (const x of [-w / 2 + 0.09, w / 2 - 0.09])
			board(out, own, [x - 0.1, low, 0], [x + 0.1, high, 0.05], beam, {
				but: "b",
			});
		const many = Math.max(1, Math.round(w / 1.9));
		for (let k = 0; k < (detail ? many : 0); k++) {
			const x = -w / 2 + (w * (k + 0.5)) / many;
			board(
				out,
				own,
				[x - 0.24, low + 1.05, -0.05],
				[x + 0.24, low + 1.6, 0.012],
				{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
				{ but: "b" },
			);
			board(
				out,
				own,
				[x - 0.3, low + 1.6, 0],
				[x + 0.3, low + 1.68, 0.36],
				planks,
				{ but: "b" },
			);
		}
	}
	const [u, v] = [wide + 0.9, broad + 0.9];
	lid(out, f, rectOf([0, 0], u, v), high - 0.05, beam, false, 0.5);
	const tip = high + Math.min(wide, broad) * 0.78;
	spire(out, f, rectOf([0, 0], u, v), high - 0.05, [0, tip, 0], {
		...roof,
		stuff: "shingle",
		tint: [0.4, 0.37, 0.33],
	});
	return tip;
}
/** A way through a fence under a small house on posts, its leaves open. */
export function timberGate(
	work: Work,
	f: Frame,
	{ pass, high, deep }: { pass: number; high: number; deep: number },
	look: Look,
) {
	const { out } = work;
	const [wide, broad] = [pass + 1.3, 3.6];
	posts(work, within(f, [0, 0, -0.6]), wide, broad, high, deep, look);
	for (const s of [-1, 1]) {
		board(
			out,
			f,
			[s * (pass / 2 + 0.36) - 0.29, -deep, -2.3],
			[s * (pass / 2 + 0.36) + 0.29, high - 0.8, 1.1],
			look.planks,
			{ but: "bd", laid: true },
		);
		board(
			out,
			f,
			[s * (pass / 2 - 0.06) - 0.05, 0.06, -3.9],
			[s * (pass / 2 - 0.06) + 0.05, 2.7, -2.3],
			look.planks,
			{ laid: true },
		);
	}
	return loft(
		work,
		within(f, [0, 0, -0.6]),
		wide + 0.5,
		broad + 0.4,
		high - 0.3,
		high + 2.1,
		look,
	);
}
/** A tower of boards on heavy posts, its topmost floor standing out. */
export function timberTower(
	work: Work,
	f: Frame,
	wide: number,
	high: number,
	deep: number,
	look: Look,
) {
	const { out } = work;
	const low = Math.max(3, high * 0.62);
	posts(work, f, wide, wide, low, deep, look);
	for (const [s, { own }] of sidesOf(
		f,
		[0, 0],
		wide - 0.3,
		wide - 0.3,
	).entries()) {
		const half = wide / 2 - 0.15;
		board(out, own, [-half, -0.4, -0.1], [half, low, 0], look.planks, {
			but: "bd",
			laid: true,
		});
		const each = low / Math.max(1, Math.round(low / 3.2));
		for (let y = each; y <= low + 0.01; y += each)
			board(out, own, [-half, y - 0.26, 0], [half, y, 0.1], look.beam, {
				but: "b",
			});
		for (const x of [-1, 1])
			bar(
				out,
				own,
				[x * half, 0.1, 0.05],
				[x * half * 0.1, each - 0.2, 0.05],
				0.2,
				0.12,
				look.beam,
				[0, 0, 1],
			);
		if (!s) {
			board(
				out,
				own,
				[-0.55, 0, -0.02],
				[0.55, 2, 0.03],
				{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
				{ but: "b" },
			);
			board(out, own, [-1.7, 0, 0.02], [-0.6, 2, 0.09], look.planks, {
				but: "b",
				laid: true,
			});
		}
	}
	return loft(work, f, wide + 1, wide + 1, low, low + 2.5, look);
}
/** A shed or a barn, its ridge along x: boards on posts, under slips of wood. */
export function timberHouse(
	work: Work,
	f: Frame,
	long: number,
	broad: number,
	eaves: number,
	look: Look,
	hall = false,
) {
	const { out, detail } = work;
	const { beam, planks } = look;
	const pitch = hall ? 1.15 : 0.95;
	for (const [s, { own, wide }] of sidesOf(f, [0, 0], long, broad).entries()) {
		board(out, own, [-wide / 2, -0.8, -0.14], [wide / 2, eaves, 0], planks, {
			but: "bd",
			laid: true,
		});
		const many = Math.max(1, Math.round(wide / 2.6));
		for (let k = 0; k <= (detail ? many : 1); k++) {
			const x = -wide / 2 + (wide * k) / (detail ? many : 1);
			board(out, own, [x - 0.1, -0.8, 0], [x + 0.1, eaves, 0.07], beam, {
				but: "b",
			});
		}
		if (s) continue;
		const w = hall ? 0.65 : 1.2;
		board(
			out,
			own,
			[-w, 0, -0.02],
			[w, 2.2, 0.03],
			{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
			{ but: "b" },
		);
		for (const e of hall ? [-1] : [-1, 1])
			board(
				out,
				own,
				[e * w * 1.5 - w / 2, 0, 0.03],
				[e * w * 1.5 + w / 2, 2.2, 0.1],
				planks,
				{ but: "b", laid: true },
			);
		for (let k = 0; k < (hall && detail ? many : 0); k++) {
			const x = -wide / 2 + (wide * (k + 0.5)) / many;
			if (Math.abs(x) > 2.2)
				board(
					out,
					own,
					[x - 0.28, 1.2, -0.02],
					[x + 0.28, 1.8, 0.02],
					{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
					{ but: "b" },
				);
		}
	}
	return gabled(out, within(f, [0, 0, 0], Math.PI / 2), {
		wide: broad,
		from: -long / 2,
		to: long / 2,
		low: eaves,
		pitch,
		over: 0.55,
		thick: 0.2,
		cover: { ...look.cover, stuff: "shingle", tint: [0.415, 0.38, 0.33] },
		under: beam,
		wall: planks,
	});
}
