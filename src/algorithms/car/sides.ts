/** What sits on its sides and its roof: handles, mirrors and rails. */
import { block, boxed, cornered, line, rounds, swept } from "../solid";
import { mix, type V } from "../vector";
import { K, type Hull } from "./body";
import type { Frame } from "./frame";
import { both, other, type Add, type Find } from "./kit";
import { bar, box } from "./panels";

const A = (h: Hull) => h.at("A");

export function sidesOn(
	f: Frame,
	h: Hull,
	find: Find,
	put1: Add,
	{ d0, b }: { d0: number; b: number },
) {
	const { v } = f;
	const has = (name: string) => h.columns.some((c) => c.name === name);
	const handles = (from: number, to: number, door: string) => {
		const one = box();
		const on = find("wall", [from, 3], [to - 1, 3]);
		bar(
			one,
			on,
			[
				[0.8, 0.72],
				[0.95, 0.76],
			],
			0.024,
			0.032,
			-0.026,
			4,
		);
		// (Each door has its own.)
		for (const side of ["L", "R"] as const)
			put1(
				`handle ${door}.${side}`,
				v.clad === "none" ? "chrome" : "trim",
				side === "L" ? one : other(one),
				`${door}.${side}`,
			);
	};
	handles(d0, b, "door1");
	if (has("C") && has("B")) handles(b, h.at("C"), "door2");
	framedWindows(f, h, find, put1, { d0, b });
	const foot = find(
		"cabin",
		[d0 > A(h) ? d0 : h.at("A+") - 1, 0],
		[d0 > A(h) ? d0 : h.at("A+") - 1, 0],
	)(0.9, 0.5).at;
	const [shell, glass] = [box(), box()];
	if (f.over) {
		// A tall one on an arm
		const at: V = [foot[0] + 0.2, foot[1] + 0.3, foot[2] + 0.08];
		boxed(
			shell,
			cornered(0.17, 0.075, 0.03, 3),
			rounds([
				[-0.02, -0.17],
				[0, -0.15, 0.02],
				[0, 0.15, 0.02],
				[-0.02, 0.17],
			]),
		);
		for (let i = 0; i < shell.position.length; i += 3) {
			shell.position[i]! += at[0];
			shell.position[i + 1]! += at[1];
			shell.position[i + 2]! += at[2];
		}
		for (const y of [0.12, -0.1])
			swept(
				shell,
				line([
					[foot[0] - 0.05, foot[1] + 0.28 + y, foot[2]],
					[at[0] - 0.02, at[1] + y, at[2] + 0.02],
				]),
				[0.018, 0.018],
				{ rows: 2 },
			);
		block(
			glass,
			[at[0] - 0.07, at[1] - 0.14, at[2] - 0.04],
			[at[0] + 0.07, at[1] + 0.14, at[2] - 0.034],
			0.001,
		);
	} else {
		const s = v.high < 1.35 ? 0.85 : 1;
		const at: V = [foot[0] + 0.022, foot[1] + 0.06, foot[2] + 0.0];
		swept(
			shell,
			line([
				at,
				[at[0] + 0.05, at[1] + 0.012, at[2] - 0.004],
				[at[0] + 0.19 * s, at[1] + 0.022, at[2] - 0.02],
			]),
			[
				(t) =>
					mix(0.1, 0.13 * s, Math.sin(t * 2.4)) *
					(t > 0.9 ? mix(1, 0.72, (t - 0.9) / 0.1) : 1),
				(t) =>
					mix(0.075, 0.1, Math.sin(t * 2.6)) *
					(t > 0.9 ? mix(1, 0.7, (t - 0.9) / 0.1) : 1),
			],
			{ rows: 10, sides: 11, up: [0, 1, 0] },
		);
		swept(
			shell,
			line([
				[foot[0] - 0.02, foot[1] - 0.01, foot[2]],
				[at[0] + 0.04, at[1] - 0.02, at[2]],
			]),
			[0.045, 0.07],
			{ rows: 2 },
		);
	}
	put1("mirror", f.over || v.clad !== "none" ? "trim" : "paint", both(shell));
	put1("mirror glass", "chrome", both(glass));
	if (v.slide === "rail" && has("C") && !f.loaded) {
		const slot = box();
		const end = has("tail") ? h.at("tail") : h.count - K - 1;
		if (end > h.at("C") + 1)
			bar(
				slot,
				find("wall", [h.at("C"), 4], [end - 1, 4]),
				[
					[0.03, 0.45],
					[0.97, 0.45],
				],
				0.022,
				0.01,
				-0.0015,
				14,
			);
		put1("slide", "trim", both(slot));
	}
	if (v.rails === "rails" && !f.loaded) {
		const D = h.at("D");
		const on = find("roof", [K - 1, 0], [K - 1, D - A(h) - 1]);
		const rail = box();
		bar(
			rail,
			on,
			[
				[0.3, 0.12],
				[0.3, 0.92],
			],
			0.026,
			0.022,
			-0.045,
			14,
		);
		for (const t of [0.13, 0.5, 0.91])
			bar(
				rail,
				on,
				[
					[0.3, t - 0.018],
					[0.3, t + 0.018],
				],
				0.024,
				0.05,
				-0.026,
				2,
			);
		put1("rails", "trim", both(rail));
	}
}

/** What the windows are set in: a strip under and over those along the side, and a dark edge round the other two. */
function framedWindows(
	f: Frame,
	h: Hull,
	find: Find,
	put1: Add,
	{ d0, b }: { d0: number; b: number },
) {
	const { v } = f;
	const [w0, w1] = [h.at("A+"), h.at("D-")];
	const c1 = h.columns.some((c) => c.name === "C") ? h.at("C") : b;
	const bright = v.clad === "none" && v.doors === "4" ? "chrome" : "gloss";
	const ends = [w0, d0, b, c1, w1];
	for (const [i, joint] of [undefined, "door1", "door2", undefined].entries()) {
		const [from, to] = [Math.max(w0, ends[i]!), Math.min(w1, ends[i + 1]!)];
		if (to <= from || (v.panes === "front" && i > 1)) continue;
		const on = find("cabin", [from, 1], [to - 1, 1]);
		for (const [at, stuff] of [
			[0.012, bright],
			[0.985, "gloss"],
		] as const) {
			const strip = box();
			bar(
				strip,
				on,
				[
					[0.004, at],
					[0.996, at],
				],
				0.019,
				0.01,
				-0.004,
				5,
			);
			for (const side of ["L", "R"] as const)
				put1(
					`window strip ${i} ${at < 0.5 ? "low" : "high"} ${side}`,
					stuff,
					side === "L" ? strip : other(strip),
					joint && `${joint}.${side}`,
				);
		}
	}
	if (f.far) return;
	const rearJoint = f.loaded || f.boot ? undefined : "lid";
	for (const [name, on, joint] of [
		["screen edge", find("cabin", [0, 1], [K - 2, 1]), undefined],
		["rear edge", find("cabin", [1 - K, 1], [-1, 1]), rearJoint],
	] as const) {
		const [edge, front] = [box(), name === "screen edge"];
		const side = front ? 0.985 : 0.015;
		const mid = front ? 0 : 1;
		bar(
			edge,
			on,
			[
				[mid, 0.978],
				[side, 0.978],
			],
			0.035,
			0.002,
			-0.0012,
			8,
		);
		bar(
			edge,
			on,
			[
				[side, 0.01],
				[side, 0.985],
			],
			0.03,
			0.002,
			-0.0012,
			6,
		);
		if (v.cowl >= 0 || !front)
			bar(
				edge,
				on,
				[
					[mid, 0.02],
					[side, 0.02],
				],
				0.03,
				0.002,
				-0.0012,
				8,
			);
		put1(name, "dark", both(edge), joint);
	}
}
