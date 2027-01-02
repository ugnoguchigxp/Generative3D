/** What its face is put together from: its grille, the openings in its bumper, its plate, and its lamps (./lamps). */
import { block, type Solid } from "../solid";
import { mix } from "../vector";
import { K, type Hull } from "./body";
import { standing, type Frame } from "./frame";
import {
	chord,
	rounded,
	sight,
	within,
	type Opening,
	type P,
	type Ring,
} from "./inlay";
import { both, type Add, type Find, type StuffName } from "./kit";
import {
	foldedAway,
	headlamps,
	rimmed,
	seenAt,
	slatted,
	spread,
	from,
	type Open,
} from "./lamps";
import { bar, box } from "./panels";

const twice = (half: Ring): Ring => [
	...half,
	...half.toReversed().map(([x, y]): P => [-x, y]),
];
export function noseOn(
	f: Frame,
	h: Hull,
	find: Find,
	open: Open,
	put1: Add,
	chance: () => number,
) {
	const { v } = f;
	const lampEnd = h.columns.some((c) => c.name === "lamp")
		? h.at("lamp")
		: K + 1;
	/** How high the lower edge of a row is in the middle of the nose, and how far out that of a column. */
	const y = (l: number) =>
		l > 4
			? find("wall", [0, 4], [0, 4])(0, 1).at[1]
			: find("wall", [0, l], [0, l])(0, 0).at[1];
	const x = (c: number, l = 3) =>
		c >= K
			? find("wall", [K - 1, l], [K - 1, l])(1, 0.5).at[0]
			: find("wall", [c, l], [c, l])(0, 0.5).at[0];
	const before = (at: number) => sight([0, at, f.zf], 0);
	const soft = mix(0.008, 0.035, v.round);
	const slats = box();
	/** What is behind an opening, and round it. */
	const behind = (
		name: string,
		o: Opening,
		deep: number,
		twin: boolean,
		ground: StuffName = "dark",
	) => {
		const own = (piece: Solid) => (twin ? both(piece) : piece);
		put1(`${name} ground`, ground, own(o.ground(deep)));
		put1(`${name} edge`, "trim", own(o.edge(deep)));
	};

	// The grille
	const middle = v.span === "middle";
	if (v.grille === "mouth") {
		// From close under the bonnet down to the chin, and wider there
		const [low, high] = [mix(y(1), y(2), 0.08), mix(y(4), y(5), 0.16)];
		const [mid, w] = [(low + high) / 2, x(K) * 0.58];
		const tall = high - low;
		const s = before(mid);
		const ring = twice([
			[w * 0.93, -tall / 2],
			[w, -tall * 0.36],
			[w * 0.8, tall / 2],
		]);
		const outline = rounded(ring, 0.035);
		const o = open(s, [outline], false);
		behind("grille", o, 0.07, false);
		slatted(
			slats,
			o,
			outline,
			Math.round(tall / 0.036),
			[0.009, 0.02, 0.028],
			10,
		);
		const [rim, plain] = [box(), box()];
		rimmed(rim, o, within(outline, 0.004), 0.016, 0.022, -0.004);
		// (What holds the plate, across it.)
		const at = -tall * 0.02;
		const ends = chord(outline, at)!;
		bar(
			plain,
			o.on,
			[
				[ends[0], at],
				[ends[1], at],
			],
			0.11,
			0.05,
			0.006,
			10,
		);
		put1("grille rim", "trim", rim);
		put1("grille bar", "gloss", plain);
	} else if (v.grille === "board") {
		// Under the windscreen, from side to side
		const [low, high] = [mix(y(3), y(4), 0.3), mix(y(4), y(5), 0.86)];
		// (Beside lamps that are as high up it ends before them.)
		const w = ["low", "swept"].includes(v.lamp) ? x(K) * 0.86 : x(K - 1) - 0.02;
		const tall = high - low;
		const outline = rounded(
			twice([
				[w * 0.93, -tall / 2],
				[w, tall / 2],
			]),
			0.035,
		);
		const o = open(before((low + high) / 2), [outline], false);
		behind("grille", o, 0.03, false, "gloss");
		slatted(
			slats,
			o,
			within(outline, 0.012),
			4,
			[tall * 0.13, 0.026, 0.004],
			8,
		);
	} else if (v.grille === "frame") {
		// One dark board with the lamps in it, and slats between them
		const [low, high] = [y(3) + 0.004, y(4) - 0.004];
		const tall = high - low;
		const w = x(K) - 0.045;
		const outline = rounded(
			twice([
				[w, -tall / 2],
				[w, tall / 2],
			]),
			0.03,
		);
		const o = open(before((low + high) / 2), [outline], false);
		behind("grille", o, 0.035, false, "gloss");
		const inner = x(K - 1) - 0.01;
		for (const t of [-0.3, 0, 0.3])
			bar(
				slats,
				o.on,
				[
					[-inner, tall * t],
					[inner, tall * t],
				],
				tall * 0.13,
				0.035,
				0.006,
				6,
			);
	} else if (v.grille !== "none") {
		const [low, high] = [y(3) + 0.006, y(4) - 0.008];
		const tall = high - low;
		const w = (middle ? x(2) : x(K - 1)) - 0.012;
		const outline = rounded(
			twice([
				[w * (middle ? 0.9 : 0.98), -tall / 2],
				[w, tall / 2],
			]),
			soft + (middle ? 0.012 : 0),
		);
		const o = open(before((low + high) / 2), [outline], false);
		behind("grille", o, 0.05, false);
		// (Never seven upright ones between round lamps, and never two halves: those are makers' own.)
		if (v.grille === "slats")
			slatted(
				slats,
				o,
				outline,
				3 + Math.floor(chance() * 3),
				[0.022, 0.024, 0.008],
				10,
			);
		if (v.grille === "bars") {
			const many = 6 + Math.floor(chance() * 2);
			for (let k = 0; k < many; k++) {
				const at = w * mix(-1, 1, (k + 0.5) / many) * 0.96;
				const ends = chord(outline, at, true)!;
				bar(
					slats,
					o.on,
					[
						[at, ends[0]],
						[at, ends[1]],
					],
					0.026,
					0.024,
					0.006,
					2,
				);
			}
		}
		if (v.grille === "net") {
			slatted(slats, o, outline, 5, [0.007, 0.012, 0.02], 10);
			for (let k = 0; k < 26; k++) {
				const at = w * mix(-1, 1, (k + 0.5) / 26) * 0.98;
				const ends = chord(outline, at, true)!;
				bar(
					slats,
					o.on,
					[
						[at, ends[0]],
						[at, ends[1]],
					],
					0.007,
					0.012,
					0.02,
					2,
				);
			}
		}
	}
	put1(
		"grille slats",
		(v.grille === "slats" && v.clad === "none") || v.grille === "board"
			? "chrome"
			: v.grille === "frame"
				? "trim"
				: "gloss",
		slats,
	);

	// The openings in the bumper
	const vents = box();
	const [y1, y2] = [y(1) + 0.006, y(2) - 0.004];
	const tall = y2 - y1;
	const low = before((y1 + y2) / 2);
	const lights = box();
	if (v.intake !== "slots" && v.grille !== "mouth") {
		const w = v.intake === "wide" ? x(3, 1) : x(2, 1) * 0.94;
		const outline = rounded(
			twice([
				[w * 0.92, -tall / 2],
				[w, tall / 2],
			]),
			soft * 1.4,
		);
		const o = open(low, [outline], false);
		behind("intake", o, 0.06, false);
		slatted(
			vents,
			o,
			outline,
			Math.max(1, Math.round(tall / 0.045)),
			[0.011, 0.02, 0.022],
			10,
		);
	}
	if (v.intake !== "wide") {
		// One at either end, seen from the corner
		const on = find("wall", [K - 1, 1], [K - 1, 1]);
		const s = sight(on(0.5, 0.5).at, f.over ? 0 : 26);
		const wide = v.intake === "three" ? 0.98 : 0.72;
		const four = (
			[
				[0.5 - wide / 2, 0.06],
				[0.5 + wide / 2, 0.12],
				[0.5 + wide / 2, 0.92],
				[0.5 - wide / 2, 0.92],
			] as const
		).map(([a, b]) => seenAt(s, on(a, b).at)) as [P, P, P, P];
		const outline = rounded(four, soft * 1.2);
		const o = open(s, [outline]);
		behind("intake side", o, 0.05, true);
		const pair = box();
		slatted(pair, o, outline, 2, [0.011, 0.02, 0.02], 4);
		put1("intake side slats", "trim", both(pair));
		const at = spread(four);
		if (v.lamp === "swept")
			bar(
				lights,
				o.on,
				from(at, [
					[-0.1, 0.06],
					[-0.1, 0.96],
				]),
				0.013,
				0.012,
				-0.003,
				4,
			);
		if (v.lamp === "oval") {
			bar(
				lights,
				o.on,
				from(at, [
					[0.02, 1.1],
					[0.98, 1.1],
				]),
				0.02,
				0.012,
				-0.004,
				6,
			);
		}
	}
	put1("intake slats", "trim", vents);
	put1("light bars", "lit", both(lights));

	if (v.lamp === "hidden") foldedAway(find, h.at("A") - K, open, put1);
	else headlamps(f, find, open, put1, lampEnd);
	turning(f, find, open, put1, lampEnd);
	plated(f, find, put1);
	if (h.at("A") > K && v.rake < 66) {
		const wipers = box();
		const glass = find("cabin", [0, 1], [2, 1]);
		bar(
			wipers,
			glass,
			[
				[0.02, 0.02],
				[0.8, 0.06],
			],
			0.014,
			0.016,
			-0.014,
			6,
		);
		put1("wipers", "trim", both(wipers));
	}
}

/** Lamps to turn by, where the headlamps have none of their own. */
function turning(f: Frame, find: Find, open: Open, put1: Add, lampEnd: number) {
	const { v } = f;
	if (v.lamp === "hidden") {
		// Long ones round the corners, white inwards and amber outwards
		const on = find("wall", [K - 1, 3], [lampEnd - 1, 3]);
		const s = sight(on(0.4, 0.4).at, 34);
		for (const [u0, u1, stuff] of [
			[-0, 0.34, "lens"],
			[0.36, 0.96, "amber"],
		] as const) {
			const four = (
				[
					[u0, 0.08],
					[u1, 0.08],
					[u1, 0.62],
					[u0, 0.62],
				] as const
			).map(([a, b]) => seenAt(s, on(a, b).at));
			const o = open(s, [four]);
			put1(`lamp ${stuff} ground`, "bowl", both(o.ground(0.03)));
			put1(`lamp ${stuff} edge`, "trim", both(o.edge(0.03)));
			put1(`lamp ${stuff}`, stuff, both(o.cover(0.003, 0.001)));
		}
	} else if (v.lamp === "round") {
		const on = find("wall", [K, 3], [lampEnd - 1, 3]);
		const s = sight(on(0.35, 0.5).at, 66);
		const four = (
			[
				[0.1, 0.12],
				[0.8, 0.12],
				[0.8, 0.9],
				[0.1, 0.9],
			] as const
		).map(([a, b]) => seenAt(s, on(a, b).at));
		const o = open(s, [rounded(four, 0.012)]);
		put1("lamp amber edge", "trim", both(o.edge(0.01)));
		put1("lamp amber", "amber", both(o.cover(0.003, -0.004)));
	}
}

/** Its number plate, on what holds it. */
function plated(f: Frame, find: Find, put1: Add) {
	// (On a bumper of its own, if there is one.)
	const own = f.v.bumper;
	const mid = find("wall", [0, own === "bar" ? 1 : 2], [0, 2]);
	const spots = [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => mid(0, t).at);
	const [y, z] = [
		spots[own === "ledge" ? 1 : 2]![1],
		Math.max(...spots.map((p) => p[2])) + standing[own],
	];
	const [plate, holder] = [box(), box()];
	block(
		plate,
		[-0.165, y - 0.055, z - 0.03],
		[0.165, y + 0.055, z + 0.012],
		0.004,
	);
	block(
		holder,
		[-0.175, y - 0.065, z - 0.03],
		[0.175, y + 0.065, z + 0.008],
		0.004,
	);
	put1("plate", "plate", plate);
	put1("plate holder", "trim", holder);
}
