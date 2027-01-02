import { isCircle } from "../algorithms/rooms";
import { block, meshOf, plate, solid } from "../algorithms/solid";
import {
	around,
	barred,
	filling,
	frameOf,
	headValue,
	joined,
	joinery,
	openIn,
	starred,
	stepped,
	upright,
	across,
} from "./kit/joinery";
import { type Part, thing } from "./kit/thing";

/** How wide its frame is, as one sees it, and how far it goes to the back and to the front. */
const FRAME = 0.04;
const DEEP = 0.045;

/** A Venetian blind runs just inside the frame, between the glass and the edge of the reveal. */
function venetian(wide: number, high: number, down: number): Part[] {
	const half = wide / 2 - 0.008;
	const rails = solid();
	const top = high - 0.04;
	const foot = top - Math.max(0.045, (high - 0.07) * down);
	block(rails, [-half, top, DEEP], [half, high - 0.004, 0.097]);
	block(rails, [-half, foot - 0.018, 0.049], [half, foot, 0.093]);
	const parts: Part[] = [{ name: "blind", stuff: "alu", shape: meshOf(rails) }];
	const count = Math.max(1, Math.round((top - foot) / 0.045));
	const slats = solid();
	for (let i = 0; i < count; i++) {
		const y = top - ((i + 0.5) * (top - foot)) / count;
		plate(
			slats,
			[
				[0.05, y - 0.013],
				[0.092, y + 0.011],
				[0.092, y + 0.013],
				[0.05, y - 0.011],
			],
			"x",
			[-half, half],
		);
	}
	const tapes = solid();
	const pairs = Math.ceil(wide / 0.85) + 1;
	for (let i = 0; i < pairs; i++) {
		const x = (i / (pairs - 1) - 0.5) * wide * 0.84;
		for (const z of [0.05, 0.092])
			block(
				tapes,
				[x - 0.004, foot, z - 0.001],
				[x + 0.004, top, z + 0.001],
				0,
			);
	}
	parts.push(
		{ name: "slats", stuff: "grey-body", shape: meshOf(slats) },
		{ name: "tapes", stuff: "thread", shape: meshOf(tapes) },
	);
	return parts;
}

export const window = thing({
	means:
		"A window with its frame, to be set into a wall: with panes that slide or open, with bars, with paper on a grid of laths, with a lattice or a pierced screen",
	values: {
		kind: {
			means:
				"what it is like: sash (two that slide up and down), casement (two leaves on hinges), sliding (sideways), grid (many panes between thin bars), fixed (one pane), shoji (paper on laths), lattice (a Chinese pattern of bars before paper) or screen (pierced, with stars between its bars)",
			usual: "sash",
			of: [
				"sash",
				"casement",
				"sliding",
				"grid",
				"fixed",
				"shoji",
				"lattice",
				"screen",
			],
		},
		head: headValue,
		wide: { means: "how wide it is", usual: 1.2, least: 0.4, most: 2.6 },
		high: { means: "how high it is", usual: 1.3, least: 0.4, most: 3 },
		across: {
			means:
				"how many panes it has side by side; 0: as many as is usual at its width",
			usual: 0,
			least: 0,
			most: 12,
		},
		up: {
			means:
				"how many panes it has one over the other; 0: as many as is usual at its height",
			usual: 0,
			least: 0,
			most: 12,
		},
		blind: {
			means:
				"how far a Venetian blind covers a flat-headed window, from the top, 0 for none",
			usual: 0,
			least: 0,
			most: 1,
		},
		stuff: {
			means: "what its frame and its bars are of",
			usual: "white-paint",
			of: joined,
		},
	},
	make({ kind, head, wide, high, across: panes, up: rows, stuff, blind }) {
		const o = filling(head, wide, high);
		const flat = head === "flat";
		const open = openIn(o, FRAME);
		const [left, right] = [-o.wide / 2 + FRAME, o.wide / 2 - FRAME];
		const boxes = { up: solid(), level: solid() };
		const [glass, screen] = [solid(), solid()];
		const many = (across: number, high: number): [number, number] => [
			Math.round(panes) || across,
			Math.round(rows) || high,
		];
		/** A leaf that is a frame with panes, its middle plane at `z`. */
		const leaf = (
			[x0, x1]: readonly [number, number],
			[y0, y1]: readonly [number, number],
			z: number,
			[n, m]: readonly [number, number],
			stile = 0.042,
		) => {
			const own = Math.min(stile, (x1 - x0) / 4, (y1 - y0) / 4);
			const deep = [z - 0.016, z + 0.016] as const;
			const ends = [x0 + own, x1 - own] as const;
			for (const x of [x0 + own / 2, x1 - own / 2])
				upright(boxes, x, [y0, y1], own, deep);
			for (const y of [y0 + own / 2, y1 - own / 2])
				across(boxes, y, ends, own, deep);
			const within = [y0 + own, y1 - own] as const;
			const bars = [z - 0.011, z + 0.011] as const;
			for (let i = 1; i < n; i++)
				upright(
					boxes,
					ends[0] + ((ends[1] - ends[0]) * i) / n,
					within,
					0.016,
					bars,
				);
			for (let i = 1; i < m; i++)
				across(
					boxes,
					within[0] + ((within[1] - within[0]) * i) / m,
					ends,
					0.016,
					bars,
				);
			block(
				glass,
				[ends[0], within[0], z - 0.002],
				[ends[1], within[1], z + 0.002],
				0,
			);
		};
		const sheet = (z: number, thick: number) =>
			plate(glass, around(o, FRAME * 0.8), "z", [z, z + thick], 40);
		const papered = kind === "shoji" || kind === "lattice";
		const [low, top] = [FRAME, high - FRAME];
		if (kind === "sash" && flat) {
			const middle = (low + top) / 2;
			const own = many(Math.max(1, Math.round(wide / 0.6)), 1);
			leaf([left, right], [low, middle + 0.02], 0.018, own);
			leaf([left, right], [middle - 0.02, top], -0.018, own);
		} else if (kind === "casement" && flat) {
			const own = many(1, Math.max(1, Math.round(high / 0.62)));
			leaf([left, -0.001], [low, top], 0, own);
			leaf([0.001, right], [low, top], 0, own);
		} else if (kind === "sliding" && flat) {
			const n = wide > 2.2 ? 4 : 2;
			const each = (right - left) / n;
			for (let k = 0; k < n; k++) {
				const near = n === 4 ? k === 1 || k === 2 : k === 0;
				leaf(
					[
						left + k * each - (k ? 0.018 : 0),
						left + (k + 1) * each + (k < n - 1 ? 0.018 : 0),
					],
					[low, top],
					near ? 0.018 : -0.018,
					many(1, 1),
					0.034,
				);
			}
		} else if (papered) {
			sheet(-0.01, 0.002);
			if (kind === "lattice")
				stepped(boxes, open, [left, right], [low, top], [-0.006, 0.012]);
			else {
				const own = many(
					Math.max(2, Math.round(o.wide / 0.24)),
					Math.max(2, Math.round(high / 0.2)),
				);
				barred(boxes, open, [left, right], own, 0.012, [-0.006, 0.01]);
			}
		} else if (kind === "screen") {
			// (What the light comes through is open: there is a pane behind it.)
			sheet(-0.03, 0.004);
			starred(screen, open, [left, right], [low, top], [-0.012, 0.012]);
		} else {
			sheet(-0.002, 0.004);
			const own =
				kind === "fixed"
					? many(1, 1)
					: many(
							Math.max(1, Math.round(o.wide / 0.38)),
							Math.max(1, Math.round(high / 0.46)),
						);
			const thin = kind === "grid" ? 0.02 : 0.026;
			barred(boxes, open, [left, right], own, thin, [-0.016, 0.016]);
		}
		// (A round one has as much of its frame lying as standing.)
		const own = joinery[stuff];
		const parts: Part[] = [
			{
				name: "frame",
				stuff: isCircle(o) ? stuff : own,
				shape: frameOf(o, 0, FRAME, [-DEEP, DEEP]),
			},
			{
				name: papered ? "paper" : "pane",
				stuff: papered ? "tea-paper" : "pane",
				shape: meshOf(glass),
			},
		];
		if (boxes.up.index.length)
			parts.push({ name: "bars", stuff: own, shape: meshOf(boxes.up) });
		if (boxes.level.index.length)
			parts.push({ name: "rails", stuff, shape: meshOf(boxes.level) });
		if (screen.index.length)
			parts.push({ name: "screen", stuff, shape: meshOf(screen) });
		if (flat && blind > 0) parts.push(...venetian(wide, high, blind));
		return { parts };
	},
});
