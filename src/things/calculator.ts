import {
	bent,
	block,
	boxed,
	cornered,
	type Flat,
	meshOf,
	plate,
	post,
	rounds,
	type Side,
	solid,
	type Solid,
	spun,
} from "../algorithms/solid";
import { add, type V } from "../algorithms/vector";
import type { StuffName } from "../parts/household/kinds";
import { deck, face, geared, KEY, onto, type Place, pocket } from "./kit/sums";
import { alike, type Made, type Part, thing } from "./kit/thing";

/** An outline with its corners cut round: each place with how round it is. */
const softened = (
	places: readonly (readonly [a: number, b: number, round: number])[],
): Flat[] =>
	places.flatMap(([a, b, round], i) => {
		if (!round) return [[a, b] as const];
		const beside = (k: number) => {
			const [c, d] = places[(i + k + places.length) % places.length]!;
			const far = Math.hypot(c - a, d - b);
			const by = Math.min(round, far * 0.45) / far;
			return [a + (c - a) * by, b + (d - b) * by] as const;
		};
		const [p, q] = [beside(-1), beside(1)];
		return Array.from({ length: 4 }, (_, k): Flat => {
			const t = k / 3;
			const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
			return [p[0] * u + a * v + q[0] * w, p[1] * u + b * v + q[1] * w];
		});
	});

/** A round key with a hollow top, its middle there. */
function button(out: Solid, place: Place, drawn = 1) {
	const first = out.position.length / 3;
	const r = place.high / 2;
	spun(
		out,
		[
			[r, -KEY.up * 0.92, 1, 0.05],
			[r * 0.92, 0, 0.5, 0.86],
			[0, -0.0008, 0, 1],
		],
		8,
	);
	const to = onto(place);
	bent(out, ([x, y, z]) => to([x * drawn, y, z]), first);
}
/** A key with four corners, its top as large as that place. */
function key(out: Solid, place: Place, deep: number, round = 0.0028) {
	const first = out.position.length / 3;
	boxed(
		out,
		cornered(place.wide, place.high, round, 2),
		[
			[0.0009, -deep, 1, 0.1],
			[0, -0.0012, 1, 0.15],
			[-0.0011, 0, 0.4, 0.92],
			[-0.0011, 0, 0, 1],
		],
		{ open: "below" },
	);
	bent(out, onto(place), first);
}

/** The one with a motor. */
function machine(paint: StuffName): Made {
	const names = [
		"case",
		"plate",
		"green",
		"white",
		"grey",
		"stop",
		"frame",
		"dial",
		"carriage",
		"carriage-frame",
		"carriage-dial",
		"carriage-knob",
		"feet",
	] as const;
	const box = Object.fromEntries(
		names.map((name) => [name, solid()]),
	) as Record<(typeof names)[number], Solid>;
	const [wide, high, deep] = geared.size;
	const [x, z] = [wide / 2, deep / 2];
	const low = 0.011;
	// Its two cheeks are a little higher than the deck between them.
	const profile = (lift: number, back: number) =>
		softened([
			[z - 0.006, low, 0.006],
			[z, 0.05 + lift, 0.014],
			[0.176, 0.058 + lift, 0.012],
			[-0.028, 0.13 + lift, 0.012],
			[back, 0.134 + lift, 0.004],
			[0.006 - z, 0.134 + lift, 0.012],
			[-z, 0.1, 0.02],
			[0.004 - z, low, 0.006],
		]);
	const cheek = 0.011;
	plate(box.case, profile(0, -0.034), "x", [cheek - x, x - cheek]);
	for (const s of [-1, 1])
		plate(
			box.case,
			profile(0.0065, -0.034),
			"x",
			s < 0 ? [-x, cheek - x] : [x - cheek, x],
		);
	for (const s of [-1, 1])
		for (const t of [-1, 1])
			post(
				box.feet,
				[s * (x - 0.03), 0, t * (z - 0.04)],
				[s * (x - 0.03), low + 0.002, t * (z - 0.04)],
				[0.024, 0.026],
				{ sides: 8 },
			);

	/** A thin board on a slope, from so far left and low to so far right and high. */
	const board = (
		out: Solid,
		on: typeof deck,
		[x0, a]: Flat,
		[x1, b]: Flat,
		[from, to]: Flat,
		hidden: readonly Side[] = ["-y"],
	) => {
		const first = out.position.length / 3;
		block(out, [x0, from, -b], [x1, to, -a], 0, hidden);
		bent(out, ([p, q, r]) => add(on.at(p, 0, q), on.up, -r), first);
	};
	const keys = geared.digits;
	board(
		box.plate,
		deck,
		[keys.at(-1)!.at[0] - 0.0115, 0.0045],
		[keys[0]!.at[0] + 0.0115, 0.1835],
		[-0.001, 0.0016],
	);
	board(box.plate, deck, [0.0085, 0.0045], [0.0685, 0.1835], [-0.001, 0.0016]);
	board(box.plate, deck, [0.0985, 0.0045], [0.1255, 0.1965], [-0.001, 0.0016]);
	// By threes in one colour, as one reads thousands.
	for (const place of keys)
		button(Math.floor(place.column / 3) % 2 ? box.white : box.green, place);
	for (const place of geared.times) button(box.grey, place, 1.5);
	for (const place of geared.controls)
		key(place.name === "stop" ? box.stop : box.grey, place, KEY.up * 0.9);

	/** A frame with a window for each number. */
	const windows = (
		frame: Solid,
		dial: Solid,
		on: typeof deck,
		row: readonly Place[],
		up: number,
	) => {
		const left = row.at(-1)!.at[0] - 0.0105;
		const right = row[0]!.at[0] + 0.0105;
		const [w, h] = [row[0]!.wide, row[0]!.high];
		for (const s of [-1, 1]) {
			const edge = up + s * (h / 2 + 0.0016);
			board(
				frame,
				on,
				[left, edge - 0.0016],
				[right, edge + 0.0016],
				[-0.001, 0.0036],
			);
		}
		const bars = [
			...row.map((it) => it.at[0] + w / 2),
			row.at(-1)!.at[0] - w / 2,
		];
		for (const [i, bar] of bars.entries()) {
			const next = i === 0 ? right : bar + (i === row.length ? 0 : 0.0068);
			const from = i === row.length ? left : bar;
			board(
				frame,
				on,
				[Math.min(from, next), up - h / 2],
				[Math.max(from, next), up + h / 2],
				[-0.001, 0.0034],
				["-y", "-z", "+z"],
			);
		}
		board(
			dial,
			on,
			[left + 0.001, up - h / 2 - 0.0005],
			[right - 0.001, up + h / 2 + 0.0005],
			[-0.002, 0.0008],
		);
	};
	const { entry, count, main } = geared.dials;
	windows(box.frame, box.dial, deck, entry, 0.1995);

	// The carriage goes to the left and right behind the keys, a little over what is under it.
	const under = 0.1365;
	plate(
		box.carriage,
		softened([
			[-0.041, under, 0.002],
			[-0.0445, 0.1385, 0.002],
			[-0.0935, 0.214, 0.012],
			[-0.11, high, 0.012],
			[0.03 - z, high, 0.02],
			[0.012 - z, 0.19, 0.02],
			[0.012 - z, under, 0.004],
		]),
		"x",
		[0.006 - x, x - 0.006],
	);
	windows(box["carriage-frame"], box["carriage-dial"], face, main, 0.0265);
	windows(box["carriage-frame"], box["carriage-dial"], face, count, 0.063);
	for (const s of [-1, 1])
		post(
			box["carriage-knob"],
			[s * (x - 0.008), 0.178, -0.13],
			[s * x, 0.178, -0.13],
			[0.03, 0.026],
			{ sides: 12 },
		);
	const stuffs: Record<(typeof names)[number], StuffName> = {
		case: paint,
		plate: "graphite",
		green: "green-plastic",
		white: "white-plastic",
		grey: "grey-body",
		stop: "clay-red",
		frame: "black-steel",
		dial: "dial",
		carriage: paint,
		"carriage-frame": "black-steel",
		"carriage-dial": "dial",
		"carriage-knob": "dark-plastic",
		feet: "rubber-dark",
	};
	return {
		parts: names.map((name): Part => ({
			name,
			stuff: stuffs[name],
			shape: meshOf(box[name]),
		})),
		grips: { both: alike({ palm: [x, 0.08, 0.02], into: [-1, 0, 0] }) },
		uses: { show: { at: main[0]!.at } },
	};
}

/** The one for the pocket. */
function small(paint: StuffName): Made {
	const [body, rim, pane, caps, others, strong] = Array.from(
		{ length: 6 },
		solid,
	) as [Solid, Solid, Solid, Solid, Solid, Solid];
	const [wide, , deep] = pocket.size;
	const top = 0.0105;
	boxed(
		body,
		cornered(wide, deep, 0.011, 5),
		rounds([
			[-0.003, 0],
			[0, 0.003, 0.002],
			[0, top - 0.0025, 0.002],
			[-0.0025, top, 0.002],
			[-0.006, top],
		]),
	);
	const { screen, keys } = pocket;
	const [sx, sy, sz] = screen.at;
	const [a, b] = [screen.wide / 2, screen.high / 2];
	block(
		rim,
		[sx - a - 0.004, top - 0.001, sz - b - 0.004],
		[sx + a + 0.004, sy - 0.0002, sz + b + 0.004],
		0.0005,
	);
	block(pane, [sx - a, top - 0.001, sz - b], [sx + a, sy, sz + b], 0.0001);
	for (const place of keys)
		key(
			place.name === "=" ? strong : /^[\d.]+$/.test(place.name) ? caps : others,
			place,
			pocket.keys[0]!.at[1] - top + 0.0005,
			0.004,
		);
	const middle: V = [wide / 2, top / 2, 0.02];
	return {
		parts: [
			{ name: "body", stuff: paint, shape: meshOf(body) },
			{ name: "rim", stuff: "black-glass", shape: meshOf(rim) },
			{ name: "pane", stuff: "lcd", shape: meshOf(pane) },
			{ name: "caps", stuff: "white-plastic", shape: meshOf(caps) },
			{ name: "others", stuff: "graphite", shape: meshOf(others) },
			{ name: "equals", stuff: "clay-red", shape: meshOf(strong) },
		],
		grips: {
			one: { palm: [0, 0, 0.02], into: [0, 1, 0], along: [0, 0, -1] },
			both: alike({ palm: middle, into: [-1, 0, 0] }),
		},
		uses: { show: { at: screen.at } },
	};
}

const paints = [
	"beige-deep",
	"grey-body",
	"paint-green",
	"dark-plastic",
] as const;

export const calculator = thing({
	means:
		"A machine for sums: one of the 1950s with a motor, rows of keys and a carriage with numbers that turn, or one for the pocket",
	values: {
		kind: {
			means:
				"what kind it is: geared (with a motor and wheels, on a desk) or pocket",
			usual: "geared",
			of: ["geared", "pocket"],
		},
		stuff: {
			means: "what its case is of; natural: as is usual for its kind",
			usual: "natural",
			of: ["natural", ...paints],
		},
	},
	make({ kind, stuff }) {
		const natural = { geared: "beige-deep", pocket: "dark-plastic" } as const;
		const paint = stuff === "natural" ? natural[kind] : stuff;
		return kind === "geared" ? machine(paint) : small(paint);
	},
});
