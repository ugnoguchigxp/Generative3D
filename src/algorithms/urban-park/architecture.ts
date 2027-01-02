/** The railings, abutments and masonry belong to the site. Street details use the same bays as the corner set. */
import { americanCity } from "../american-city";
import { cityBlocks } from "../american-city/blocks";
import { shopRow } from "../american-city/row";
import { cityShape } from "../american-city/fronts";
import { CROSS, DROP, HALF, RAMP } from "../american-city/street";
import {
	bar,
	board,
	built,
	frame,
	quad,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import type { Worded } from "../station";
import type { V } from "../vector";
import type { Park } from "./index";
import { avenue, kerb, street, terrace as t, walk } from "./land";

const iron: Of = { stuff: "iron", tint: [0.137, 0.176, 0.165] };
const gilt: Of = { stuff: "iron", tint: [0.716, 0.576, 0.32] };
const granite: Of = { stuff: "ashlar", tint: [0.55, 0.526, 0.468] };
const trim: Of = { stuff: "concrete", tint: [0.759, 0.707, 0.61] };
const cream: Of = { stuff: "paint", tint: [0.833, 0.81, 0.703] };
const slate: Of = { stuff: "paint", tint: [0.092, 0.226, 0.179] };
const light: Of = { stuff: "lamp", tint: [0.959, 0.85, 0.636] };
function sign(
	out: Built,
	lines: Worded[],
	f: Frame,
	text: string,
	width: number,
	high: number,
) {
	board(out, f, [-width / 2, -high / 2, -0.09], [width / 2, high / 2, 0], gilt);
	board(
		out,
		f,
		[-width / 2 + 0.026, -high / 2 + 0.026, -0.092],
		[width / 2 - 0.026, high / 2 - 0.026, 0.013],
		slate,
	);
	lines.push({
		in: within(f, [0, 0, 0.015]),
		at: [0, 0],
		words: text,
		type: "heavy",
		high: high * 0.44,
		most: width * 0.86,
		down: false,
		ink: [0.909, 0.865, 0.728],
		seed: 41,
	});
}
function column(out: Built, f: Frame) {
	board(out, f, [-0.78, -0.12, -0.78], [0.78, 0.36, 0.78], granite);
	for (let j = 0; j < 8; j++)
		board(
			out,
			f,
			[-0.59, 0.35 + j * 0.346, -0.59],
			[0.59, 0.687 + j * 0.346, 0.59],
			j === 1 || j === 6 ? trim : granite,
		);
	board(out, f, [-0.578, 0.25, -0.578], [0.578, 3.14, 0.578], granite);
	for (const [y, r] of [
		[0.33, 0.695],
		[2.97, 0.647],
		[3.13, 0.751],
	] as const)
		board(out, f, [-r, y, -r], [r, y + 0.149, r], trim);
	turned(
		out,
		f,
		[0, 3.27, 0],
		[
			[0.51, 0],
			[0.51, 0.14],
			[0.32, 0.21],
			[0.238, 0.37],
			[0.37, 0.43],
			[0.4, 0.49],
		],
		iron,
		8,
	);
	turned(
		out,
		f,
		[0, 3.72, 0],
		[
			[0.32, 0],
			[0.395, 0.28],
			[0.35, 0.59],
			[0.214, 0.75],
			[0, 0.784],
		],
		light,
		10,
	);
	turned(
		out,
		f,
		[0, 4.42, 0],
		[
			[0.345, 0],
			[0.345, 0.08],
			[0.082, 0.232],
			[0.093, 0.301],
			[0, 0.477],
		],
		iron,
	);
}
function gate(
	out: Built,
	lines: Worded[],
	f: Frame,
	half: number,
	grand: boolean,
) {
	for (const side of [-1, 1]) {
		const post = within(f, [side * (half + 0.81), 0, 0]);
		column(out, post);
		for (const dir of [0, Math.PI])
			sign(
				out,
				lines,
				within(within(post, [0, 1.86, 0], dir), [0, 0, 0.6]),
				"PARK",
				1.08,
				0.48,
			);
		const span = grand ? 29 : 8;
		const start = half + 1.42;
		const run = within(f, [side * (start + span / 2), 0, 0]);
		board(out, run, [-span / 2, -0.15, -0.23], [span / 2, 0.36, 0.23], granite);
		for (const y of [0.54, 1.68, 1.87])
			board(
				out,
				run,
				[-span / 2, y, -0.056],
				[span / 2, y + 0.054, 0.056],
				iron,
			);
		const n = Math.ceil(span / 0.194);
		for (let j = 0; j <= n; j++) {
			const x = (j / n - 0.5) * span;
			if (j % 13 === 0)
				turned(
					out,
					run,
					[x, 0.36, 0],
					[
						[0.102, 0],
						[0.085, 1.61],
						[0.12, 1.696],
						[0.084, 1.79],
						[0, 1.877],
					],
					iron,
					8,
				);
			else {
				board(
					out,
					run,
					[x - 0.021, 0.33, -0.022],
					[x + 0.021, 2.015, 0.022],
					iron,
					{ but: "td" },
				);
				turned(
					out,
					run,
					[x, 1.996, 0],
					[
						[0.026, 0],
						[0.057, 0.061],
						[0, 0.188],
					],
					iron,
					4,
				);
			}
		}
		if (grand) {
			const plaque = within(f, [side * 9.21, 1.34, 0.125]);
			sign(
				out,
				lines,
				plaque,
				side < 0 ? "LINDEN  PARK" : "SOUTH  GATE",
				4.73,
				0.84,
			);
			if (side < 0)
				sign(
					out,
					lines,
					within(plaque, [0, -0.69, 0]),
					"EST.   1872",
					2.56,
					0.434,
				);
		}
	}
}
function court(out: Built) {
	const high = t.rise * t.n;
	const center = frame([0, 0, t.z]);
	board(out, center, [-t.x, 0, -t.half], [t.x, high, t.half], {
		stuff: "paving",
		tint: [0.712, 0.595, 0.468],
	});
	for (const s of [-1, 1]) {
		const front = within(center, [0, 0, 0], s < 0 ? Math.PI : 0);
		for (let j = 1; j < t.n; j++) {
			const z = t.half + t.run * (j - 1),
				y = (t.n - j) * t.rise;
			board(out, front, [-t.stairs, 0, z], [t.stairs, y, z + t.run], trim);
			board(
				out,
				front,
				[-t.stairs, y - 0.049, z + t.run],
				[t.stairs, y, z + t.run + 0.039],
				cream,
			);
		}
		for (const direction of [-1, 1]) {
			const f = within(front, [(t.stairs + 0.29) * direction, 0, t.half]);
			board(out, f, [-0.245, 0, -0.3], [0.245, high + 0.166, 0.519], granite);
			bar(
				out,
				f,
				[0, high + 0.18, 0],
				[0, 0.203, t.n * t.run],
				0.499,
				0.315,
				trim,
			);
			for (let j = 0; j <= 8; j++) {
				const z = j * t.run;
				turned(
					out,
					f,
					[0, high - j * t.rise + 0.14, z],
					[
						[0.117, 0],
						[0.117, 0.15],
						[0.069, 0.22],
						[0.125, 0.38],
						[0.061, 0.64],
						[0.097, 0.73],
						[0.098, 0.85],
					],
					cream,
					8,
				);
			}
			bar(
				out,
				f,
				[0, high + 0.98, 0],
				[0, 0.98, t.n * t.run],
				0.34,
				0.142,
				trim,
			);
			for (const z of [0, t.n * t.run]) {
				const y = z ? 0 : high;
				board(
					out,
					f,
					[-0.32, 0, z - 0.32],
					[0.32, y + 1.12, z + 0.32],
					granite,
				);
				board(
					out,
					f,
					[-0.383, y + 1.11, z - 0.383],
					[0.383, y + 1.25, z + 0.383],
					trim,
				);
			}
		}
		const rail = within(center, [s * (t.x - 0.2), high, 0], Math.PI / 2);
		board(out, rail, [-9, 0, -0.205], [9, 0.16, 0.205], trim);
		board(out, rail, [-9, 1.01, -0.186], [9, 1.16, 0.186], trim);
		for (let i = -24; i <= 24; i++) {
			const x = i * 0.37;
			if (i % 8)
				turned(
					out,
					rail,
					[x, 0.16, 0],
					[
						[0.11, 0],
						[0.11, 0.087],
						[0.071, 0.18],
						[0.13, 0.36],
						[0.062, 0.655],
						[0.125, 0.77],
						[0.125, 0.85],
					],
					cream,
					8,
				);
			else
				board(
					out,
					rail,
					[x - 0.21, 0, -0.219],
					[x + 0.21, 1.26, 0.219],
					granite,
				);
		}
	}
}

/** The garland follows the actual deck and leaves its walking width clear. */
function garlands(out: Built, park: Park) {
	const {
		bx,
		bz,
		crossingBridge: { deck },
	} = park;
	if (park.values.bridge !== "iron") return;
	const f = frame([bx, 0, bz], Math.PI / 2);
	for (const side of [-1, 1]) {
		for (let j = -10; j <= 10; j++) {
			const z = side * 1.654;
			const circle = Array.from({ length: 17 }, (_, i): V => {
				const a = (i * Math.PI) / 8,
					x = j + 0.316 * Math.cos(a);
				return [x, deck.at(x) + 0.569 + 0.307 * Math.sin(a), z];
			});
			swept(out, f, circle, rounded(0.037, 5), cream);
		}
		for (const x of [-9.8, 9.8]) {
			const g = within(f, [x, deck.at(x), side * 1.538]);
			turned(
				out,
				g,
				[0, 0, 0],
				[
					[0.179, 0],
					[0.194, 0.1],
					[0.118, 0.24],
					[0.128, 1.12],
					[0.245, 1.19],
					[0.245, 1.31],
					[0, 1.31],
				],
				cream,
			);
			turned(
				out,
				g,
				[0, 1.31, 0],
				[
					[0.117, 0],
					[0.148, 0.144],
					[0.133, 0.299],
					[0, 0.358],
				],
				light,
			);
			turned(
				out,
				g,
				[0, 1.592, 0],
				[
					[0.151, 0],
					[0.157, 0.04],
					[0.067, 0.109],
					[0.051, 0.156],
					[0, 0.217],
				],
				gilt,
				8,
			);
		}
	}
}

/** The landing faces the lake. The coping is unbroken, the railing returns into both banks. */
function landing(out: Built, park: Park) {
	const [x, z] = park.pins.lookout;
	const base = frame([x, 0, z - 4]);
	board(out, base, [-4.5, -2.62, -0.75], [4.5, 0.014, 2.2], granite);
	for (let i = -4; i <= 4; i++) {
		board(out, base, [i - 0.495, 0.014, -0.79], [i + 0.495, 0.18, -0.26], trim);
		const f = within(base, [i, 0.18, -0.5]);
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[0.109, 0],
				[0.095, 0.115],
				[0.043, 0.179],
				[0.043, 0.871],
				[0.086, 0.907],
				[0.078, 0.982],
				[0, 1.046],
			],
			iron,
			8,
		);
		if (i !== 4)
			for (let j = 1; j <= 6; j++) {
				const u = j / 7;
				board(
					out,
					f,
					[u - 0.014, 0.15, -0.014],
					[u + 0.014, 0.92, 0.014],
					iron,
				);
			}
	}
	for (const y of [0.304, 1.054])
		board(out, base, [-4, y, -0.54], [4, y + 0.062, -0.46], iron);
	for (const s of [-1, 1]) {
		const f = within(base, [4.21 * s, 0, -0.5]);
		board(out, f, [-0.28, 0.014, -0.291], [0.28, 1.24, 0.29], granite);
		board(out, f, [-0.344, 1.24, -0.35], [0.344, 1.36, 0.35], trim);
	}
}
/** Follow the edge of the grass, leaving an opening where the feeder path ends. */
function lawnEdge(out: Built, p: Park) {
	const [x, z] = p.lawn,
		[a, b] = p.radius;
	const home = frame([0, 0, 0]);
	let last: V | undefined;
	for (let angle = -0.64; angle < 1.28; angle += 2.48 / Math.max(a, b)) {
		const u = x + a * Math.cos(angle),
			v = z + b * Math.sin(angle),
			y = p.bedAt(u, v);
		if (
			p.pathAt(u, v) < 1.9 ||
			p.fittings.some((it) => Math.hypot(it.x - u, it.z - v) < 2) ||
			p.trees.some((it) => Math.hypot(it.x - u, it.z - v) < 0.98)
		) {
			last = undefined;
			continue;
		}
		const current: V = [u, y + 0.52, v];
		turned(
			out,
			home,
			[u, y - 0.07, v],
			[
				[0.043, 0],
				[0.04, 0.61],
				[0.069, 0.66],
				[0.042, 0.703],
				[0, 0.728],
			],
			iron,
			7,
		);
		if (last) {
			const mid: V = [
				(last[0] + u) / 2,
				(last[1] + current[1]) / 2 - 0.118,
				(last[2] + v) / 2,
			];
			bar(out, home, last, mid, 0.019, 0.019, iron);
			bar(out, home, mid, current, 0.019, 0.019, iron);
		}
		last = current;
	}
}
function sidewalk(out: Built, park: Park) {
	const pavement: Of = { stuff: "paving", tint: [0.588, 0.59, 0.56] };
	for (const side of [1, -1]) {
		const f = frame(
			[0, 0, park.h + (side === 1 ? 0 : street)],
			side === 1 ? 0 : Math.PI,
		);
		const end = park.w + 14;
		const spans: P[] = [[-end, -HALF]];
		if (side === 1) spans.push([HALF, end]);
		else spans.push([HALF, kerb - CROSS], [avenue - kerb - CROSS, end]);
		for (const [a, b] of spans) {
			board(out, f, [a, -DROP, 0], [b, 0, walk - 0.24], pavement);
			for (let x = a; x < b; x += 1.53)
				board(
					out,
					f,
					[x, -DROP, walk - 0.24],
					[Math.min(b, x + 1.522), 0.008, walk],
					trim,
					{ but: "db" },
				);
		}
		board(out, f, [-HALF, -DROP, 0], [HALF, 0, walk - RAMP], pavement, {
			but: "df",
		});
		quad(
			out,
			f,
			[
				[-HALF, -DROP, walk],
				[HALF, -DROP, walk],
				[HALF, 0, walk - RAMP],
				[-HALF, 0, walk - RAMP],
			],
			pavement,
		);
		const ramp = (d: number) => -DROP * (1 - d / RAMP) + 0.003;
		quad(
			out,
			f,
			[
				[-HALF, ramp(0.34), walk - 0.34],
				[HALF, ramp(0.34), walk - 0.34],
				[HALF, ramp(0.708), walk - 0.708],
				[-HALF, ramp(0.708), walk - 0.708],
			],
			{ stuff: "tactile", tint: [0.724, 0.552, 0.247] },
		);
		const mast = within(f, [3.74, 0, walk - 0.61]);
		turned(
			out,
			mast,
			[0, 0, 0],
			[
				[0.252, 0],
				[0.246, 0.696],
				[0.109, 0.781],
				[0.077, 5.838],
				[0, 5.87],
			],
			iron,
		);
		bar(out, mast, [0, 5.66, 0], [0, 5.66, 4.45], 0.118, 0.118, iron);
		bar(out, mast, [0, 4.87, 0], [0, 5.66, 1.85], 0.064, 0.061, iron);
	}
}
export function masonry(park: Park) {
	const out = built(),
		lines: Worded[] = [];
	gate(out, lines, frame([0, 0, park.h]), 4.35, true);
	gate(out, lines, frame([0, 0, -park.h], Math.PI), 2.19, false);
	for (const s of [-1, 1])
		gate(
			out,
			lines,
			frame(
				[s * park.w, 0, s < 0 ? park.pins.westGate[1] : park.pins.eastGate[1]],
				(s * Math.PI) / 2,
			),
			2.39,
			false,
		);
	court(out);
	landing(out, park);
	lawnEdge(out, park);
	garlands(out, park);
	sidewalk(out, park);
	for (const p of park.fittings)
		if (p.kind === "sign") {
			const f = frame([p.x, park.groundAt(p.x, p.z), p.z], p.turn);
			turned(
				out,
				f,
				[0, 0, 0],
				[
					[0.092, 0],
					[0.092, 0.224],
					[0.055, 0.29],
					[0.046, 2.75],
					[0, 2.8],
				],
				iron,
			);
			for (const [i, name] of [
				"THE  LAKE",
				"WEST  GREEN",
				"STONE  TERRACE",
			].entries())
				sign(
					out,
					lines,
					within(f, [0, 2.48 - i * 0.354, 0.072]),
					name,
					1.53,
					0.343,
				);
		}
	return { out, lines };
}
export function neighbourhood(park: Park) {
	const town = americanCity({ street, avenue, sheds: 1 }, park.seed);
	// Only the south side is built. Both kerbs and the park-side trees belong to the park.
	town.lots = town.lots.filter((it) => it.z < -0.1 && Math.abs(it.x) < 295);
	town.stores = shopRow(town.lots, town.roads);
	const {
		shape: lots,
		panes,
		net,
		lines,
		blocks,
	} = cityShape({
		...town,
		roads: { ...town.roads, corners: [], outer: [] },
		trees: [],
	});
	const displays = town.props.filter(
		(item) =>
			item.at[2] >= 0 &&
			item.at[2] < walk &&
			(item.name === "crate" || item.name === "produce"),
	);
	const home = frame([CROSS, 0, park.h + street], Math.PI);
	const groups = blocks.map((p) => ({
		...p,
		x: CROSS - p.x,
		z: park.h + street - p.z,
		quarter: (p.quarter + 2) % 4,
	}));
	town.lots = park.plots;
	town.shops = [];
	return {
		lots,
		panes,
		net,
		displays,
		lines: lines.map((l) => ({
			...l,
			in: within(home, l.in.at, Math.atan2(l.in.z[0], l.in.z[2])),
		})),
		groups: groups.concat(cityBlocks(town, lots)),
		home,
	};
}
