/** Waterfalls (src/algorithms/waterfall): what goes over the lip, how it comes down, and the shapes that come of it. */
import { expect, test } from "bun:test";
import { whole } from "../src/algorithms/crag";
import {
	fitted,
	sizeOf,
	tornPicture,
	veilPicture,
	waterAt,
	waterfall,
	waterfallKinds,
	type WaterfallForm,
	type WaterfallName,
} from "../src/algorithms/waterfall";
import {
	drop,
	evenly,
	fallen,
	HEAVY,
	timeFor,
} from "../src/algorithms/waterfall/drop";
import { faceAt } from "../src/algorithms/waterfall/faces";
import { brinks, G } from "../src/algorithms/waterfall/flow";
import { rounded } from "../src/algorithms/waterfall/line";
import { gathered } from "../src/algorithms/waterfall/sheet";
import {
	fallFragment,
	poolFragment,
	ROUND,
} from "../src/parts/waterfalls/glsl";
import { landOf, siteOf, valleyLand } from "../src/stages/waterfalls/ground";
import {
	waterfallAsked,
	waterfallStages,
	waterfallValues,
} from "../src/stages/waterfalls/plan";
import { layoutOf } from "../src/stages/waterfalls/site";
import { aloneOf } from "./alone";

const names = Object.keys(waterfallKinds) as WaterfallName[];
const { horseshoe } = waterfallKinds;
type Corner = readonly [x: number, y: number, z: number];
const mean = (all: readonly number[]) =>
	all.reduce((sum, v) => sum + v, 0) / all.length;
const over = (form: WaterfallForm, flow = form.flow) =>
	brinks(rounded(form.lip, form.fine), { ...form, flow }, 7);

test.each(names)(
	"over the lip of %s goes as much water as is asked for, and with more of it none of it gets shallower",
	(name) => {
		const form = waterfallKinds[name];
		const line = rounded(form.lip, form.fine);
		const each = line.at(-1)!.u / (line.length - 1);
		let before = line.map(() => ({ q: 0, deep: 0, fast: 0, holds: 0 }));
		for (const much of [0.02, 0.2, 1, 2]) {
			const flow = form.flow * much;
			const { brinks: now } = over(form, flow);
			const sum = now.reduce((all, { q }) => all + q * each, 0);
			expect(Math.abs(sum / flow - 1)).toBeLessThan(0.001);
			now.forEach(({ q, deep, holds }, i) => {
				expect(q).toBeGreaterThanOrEqual(before[i]!.q - 1e-9);
				expect(deep).toBeGreaterThanOrEqual(before[i]!.deep - 1e-9);
				if (before[i]!.q) expect(holds).toBeGreaterThan(before[i]!.holds);
			});
			before = now;
		}
	},
);

test("the horseshoe of a summer's day now is as deep on its lip, and falls for as long, as is told of it", () => {
	// (As long as it is today: 670 m of lip, 2520 cubic metres a second.)
	const line = rounded(
		[
			[0, 0],
			[670, 0],
		],
		2,
	);
	const { brinks: now } = brinks(line, { ...horseshoe, flow: 2520 }, 7);
	const wet = now.filter(({ q }) => q > 0).map(({ deep }) => deep);
	expect(mean(wet)).toBeWithin(0.6, 1);
	expect(timeFor(horseshoe.high, HEAVY)).toBeWithin(3.3, 3.5);
});

test("the pattern goes at the foot of the horseshoe five times as fast as over its lip, or faster", () => {
	const { sheet, told } = waterfall(horseshoe, 7);
	const { data: water } = sheet.extra.water!;
	const last: number[] = [];
	for (let k = 1; k < sheet.position.length / 3; k++) {
		if (sheet.position[k * 3 + 1] !== 0 || !(water[k * 4 + 3]! > 0)) continue;
		const fell = sheet.position[k * 3 - 2]!;
		last.push(fell / (water[k * 4 + 1]! - water[k * 4 - 3]!));
	}
	expect(last.length).toBeGreaterThan(300);
	expect(mean(last) / told.fast).toBeGreaterThan(5);
});

test("with little water left, a wide lip falls apart into threads", () => {
	const wet = (flow: number) => {
		const { brinks: now } = over(horseshoe, flow);
		return now.filter(({ q }) => q > 0).length / now.length;
	};
	expect(wet(5200)).toBeGreaterThan(0.95);
	expect(wet(200)).toBeWithin(0.2, 0.9);
	expect(wet(40)).toBeLessThan(wet(200));
});

test("what falls through the air goes as it does without any while it is slow, and never faster than it may", () => {
	for (const down of [0.5, 5, 50]) {
		const free = Math.sqrt((2 * down) / G);
		expect(timeFor(down, 4000) / free).toBeWithin(0.999, 1.01);
		expect(timeFor(down, 15)).toBeGreaterThan(timeFor(down, HEAVY));
		for (const first of [0, 3]) {
			const { down: back } = fallen(timeFor(down, 15, first), 15, first);
			expect(back).toBeCloseTo(down, 5);
		}
	}
	expect(fallen(60, 15).fast).toBeWithin(14.9, 15.0001);
});

test("on its way down it strikes each step once, never goes into the rock, and gets later and later", () => {
	const ledges = [
		[3, 2.4],
		[4, 3],
		[2.5, 3],
	] as const;
	const face = faceAt(
		{
			...waterfallKinds.steps,
			high: 14,
			ledges,
			lean: 0.05,
			talus: 0,
			uneven: 0,
		},
		{ x: 0, z: 0 },
	);
	const way = drop(face, { fast: 2, holds: 3 });
	const strikes = way.filter(({ touch }, i) => i && touch > way[i - 1]!.touch);
	expect(strikes).toHaveLength(ledges.length);
	expect(way.at(-1)!.y).toBe(0);
	for (let i = 1; i < way.length; i++) {
		const [a, b] = [way[i - 1]!, way[i]!];
		expect(b.t).toBeGreaterThanOrEqual(a.t);
		expect(b.light).toBeGreaterThanOrEqual(a.light);
		expect(b.y).toBeLessThanOrEqual(a.y + 1e-9);
		expect(b.out).toBeGreaterThanOrEqual(a.out - 1e-9);
	}
	const rockAt = (x: number) => {
		const k = face.findLastIndex(([out]) => out <= x + 1e-9);
		const [a, b] = [face[k]!, face[k + 1]];
		return b ? a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) : 0;
	};
	for (const { out, y } of way) expect(y).toBeGreaterThan(rockAt(out) - 0.02);
	// The rows of the sheet lie as far from each other in time.
	const rows = evenly(way, 24);
	const each = rows[1]!.t;
	rows.forEach(({ t }, i) => expect(t).toBeCloseTo(each * i, 6));
});

test.each(names)(
	"the shapes of %s are whole, and the same each time",
	(name) => {
		const form: WaterfallForm = waterfallKinds[name];
		const [one, same] = [waterfall(form, 7), waterfall(form, 7)];
		for (const part of ["sheet", "behind", "cliff", "pool"] as const) {
			const { position, normal, index, extra } = one[part];
			expect(position).toEqual(same[part].position);
			for (const list of [
				position,
				normal,
				...Object.values(extra).map(({ data }) => data),
			])
				expect(list.every(Number.isFinite)).toBe(true);
			expect(index.length).toBeGreaterThan(100);
			const most = index.reduce((a, b) => Math.max(a, b), 0);
			expect(most).toBeLessThan(position.length / 3);
		}
		// The sheet shows its outside, away from the rock.
		const { position, normal, index } = one.sheet;
		let [wrong, all] = [0, 0];
		const at = (list: Float32Array, k: number) =>
			[list[k * 3]!, list[k * 3 + 1]!, list[k * 3 + 2]!] as const;
		for (let i = 0; i < index.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map((k) => at(position, index[i + k]!));
			const [p, q] = [b!, c!].map((to) => to.map((v, k) => v - a![k]!));
			const n = [0, 1, 2].map((k) => {
				const [u, v] = [(k + 1) % 3, (k + 2) % 3];
				return p![u]! * q![v]! - p![v]! * q![u]!;
			});
			const told = at(normal, index[i]!);
			const area = Math.hypot(...n);
			all += area;
			if (n[0]! * told[0] + n[1]! * told[1] + n[2]! * told[2] < 0)
				wrong += area;
		}
		// (But where it folds on the edge of a step, where a thick stream parts from what is thin beside it, and where it goes aside.)
		expect(wrong / all).toBeLessThan(
			form.gathers ? 0.08 : form.notches.length ? 0.05 : 0.02,
		);
		const { water } = one.sheet.extra;
		const thick = Array.from(water!.data).filter((_, i) => i % 4 === 3);
		expect(Math.min(...thick)).toBeGreaterThanOrEqual(0);
		// (Each piece of spray is drawn: of the fall and of its springs so many at most.)
		expect(one.spray.length).toBeLessThan(1300);
		for (const it of one.spray) {
			for (const v of [...it.at, ...it.fast])
				expect(Number.isFinite(v)).toBe(true);
			expect(it.wide).toBeGreaterThan(0);
			expect(it.lasts).toBeGreaterThan(0);
			expect(it.thick).toBeGreaterThanOrEqual(0);
			expect(it.thick).toBeLessThanOrEqual(1);
		}
	},
);

test("values that no waterfall comes of are told of by their names", () => {
	const wrong = (more: Partial<WaterfallForm>, seed = 7) =>
		expect(() => waterfall({ ...waterfallKinds.garden, ...more }, seed));
	wrong({ flow: 0 }).toThrow("flow");
	wrong({ high: Number.NaN }).toThrow("high");
	wrong({ lip: [[0, 0]] }).toThrow("lip");
	wrong({
		ledges: [
			[2, 0.3],
			[2, 0.3],
		],
	}).toThrow("ledges");
	wrong({ talus: 2.2 }).toThrow("talus");
	wrong({ fine: 0.0001 }).toThrow("fine");
	wrong({}, 0.5).toThrow("seed");
	wrong({ fine: 1e-6 }).toThrow("fine");
	wrong({
		lip: [
			[0, 0],
			[3, 0],
			[0, 0],
		],
	}).toThrow("ends of the lip");
	expect(() =>
		waterfall(
			{ ...waterfallKinds.steps, ragged: [14 / 3, 3.4], talus: 0.9 },
			7,
		),
	).toThrow("ledges");
	for (const name of names)
		for (const more of [
			{ flow: waterfallKinds[name].flow * 0.05 },
			{ flow: waterfallKinds[name].flow * 2 },
			{ mist: [0, 0] as const },
			{ river: [0.5, 0, 0] as const },
		])
			expect(
				waterfall({ ...waterfallKinds[name], ...more }, 3).told.seconds,
			).toBeGreaterThan(0.3);
});

test("the cliff stands up to the ground on it, whatever rock it is of", () => {
	const kept = (form: WaterfallForm) => {
		const { cliff, edge } = waterfall(form, 7);
		for (const it of edge.filter((_, i) => i % 9 === 4)) {
			let top = 0;
			for (let i = 0; i < cliff.position.length; i += 3)
				if (
					Math.hypot(cliff.position[i]! - it.x, cliff.position[i + 2]! - it.z) <
					form.rock.block[0] * 1.5 + form.rock.push
				)
					top = Math.max(top, cliff.position[i + 1]!);
			expect(top).toBeGreaterThan(it.top - form.rock.block[1] * 0.75);
		}
	};
	const { rock, banks } = horseshoe;
	kept(horseshoe);
	kept({ ...horseshoe, rock: { ...rock, cap: 0 } });
	kept({ ...horseshoe, rock: { ...rock, cap: 1 } });
	kept({ ...horseshoe, rock: { ...rock, block: [7, 2] } });
	const [x, z] = banks[1].at(-1)!;
	kept({ ...horseshoe, banks: [banks[0], [...banks[1], [x + 400, z + 300]]] });
	kept({
		...waterfallKinds.steps,
		ledges: [[0.1, 0.5], ...waterfallKinds.steps.ledges],
	});
});

test("a waterfall is made alone, where there is nothing but the language", async () => {
	const alone = await aloneOf<{ waterfall: typeof waterfall }>("waterfall");
	const { garden } = waterfallKinds;
	expect(Array.from(alone.waterfall(garden, 7).sheet.position)).toEqual(
		Array.from(waterfall(garden, 7).sheet.position),
	);
});

test("each layer of the pattern comes round with the clock, and none of it is quicker than two pictures", () => {
	const shader = fallFragment("");
	const layers = [
		...shader.matchAll(/(?:heavy|light|skewed) \/ ([\d.]+)\), ([\d.]+)/g),
	];
	expect(layers.length).toBeGreaterThan(2);
	for (const [, seconds, rows] of layers) {
		expect(Number(seconds)).toBeGreaterThan(2 / 24);
		expect(Number(seconds) * Number(rows)).toBeCloseTo(ROUND, 1);
	}
	// The pictures it reads come round after a whole number of times too, or as often as it is told by `uBeats`.
	const pictures = [
		...shader.matchAll(/heavy \/ ([\d.]+)(?: \+ [\d.]+)?\)\)/g),
	];
	expect(pictures.length).toBeGreaterThan(3);
	for (const [, seconds] of pictures)
		expect(ROUND / Number(seconds)).toBeCloseTo(
			Math.round(ROUND / Number(seconds)),
			6,
		);
	const told = [...shader.matchAll(/uBeats\.\w \/ ([\d.]+)/g)];
	expect(told.length).toBeGreaterThan(2);
	for (const [, seconds] of told) expect(Number(seconds)).toBe(ROUND);
	// And so does the spray over it: what has no end of its own must not go with the clock.
	for (const one of [shader, poolFragment("")]) {
		expect(one).not.toMatch(/(?:noise2|fbm2|rockNoise)\([^;]*uFall/);
		const [, many, all] = one.match(/uFall \* ([\d.]+) \/ ([\d.]+)\)/)!;
		expect(Number(all)).toBe(ROUND);
		expect(Number.isInteger(Number(many))).toBe(true);
	}
});

test.each(names)(
	"%s: whoever stands before it stands on the land that is drawn",
	(name) => {
		const site = siteOf(waterfallAsked({ falls: name }));
		const before = valleyLand(site);
		const land = [...landOf(site), ...(before ? [before] : [])];
		const drawnAt = (x: number, z: number) => {
			let top = -Infinity;
			for (const { position: p, index } of land)
				for (let i = 0; i < index.length; i += 3) {
					const [a, b, c] = [0, 1, 2].map((k) => {
						const n = index[i + k]! * 3;
						return [p[n]!, p[n + 1]!, p[n + 2]!] as const;
					}) as [Corner, Corner, Corner];
					const d =
						(b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
					if (!d) continue;
					const u =
						((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
					const v =
						((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
					if (Math.min(u, v, 1 - u - v) < -1e-6) continue;
					top = Math.max(top, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
				}
			return top;
		};
		const { marks } = waterfallStages.waterfall.as!({ falls: name });
		for (const { at } of Object.values(marks))
			expect(Math.abs(drawnAt(at[0], at[1]))).toBeLessThan(0.03);
	},
);

test("asked for as wide, as high and with as much water as one likes, each is that and changes nothing else", () => {
	for (const name of names) {
		const kind: WaterfallForm = waterfallKinds[name];
		expect(fitted(kind, {})).toBe(kind);
		const usual = sizeOf(kind);
		for (const asked of [
			{ wide: usual.wide * 2 },
			{ high: usual.high * 0.5 },
			{ flow: usual.flow * 6 },
			{ wide: 40, high: 30, flow: 12 },
		]) {
			const now = sizeOf(fitted(kind, asked));
			for (const key of ["wide", "high", "flow"] as const)
				expect(now[key] / { ...usual, ...asked }[key]).toBeCloseTo(1, 6);
		}
	}
});

test("the same water over a wider lip is thinner, and more of it over the same lip thicker", () => {
	const deep = (asked: Parameters<typeof fitted>[1]) =>
		waterfall(fitted(waterfallKinds.harajiri, asked), 7).told.deep;
	const { wide, flow } = sizeOf(waterfallKinds.harajiri);
	expect(deep({ wide: wide * 2 })).toBeLessThan(deep({}));
	expect(deep({ flow: flow * 4 })).toBeGreaterThan(deep({}) * 1.5);
});

const { width, height, flow } = waterfallValues;
const ends = [width.least, width.most].flatMap((w) =>
	[height.least, height.most].flatMap((h) =>
		[flow.least, flow.most].map((f) => ({ width: w, height: h, flow: f })),
	),
);
test.each(names)(
	"%s can be made as small and as large as the stage lets one ask for",
	(falls) => {
		for (const size of ends) {
			const { form } = layoutOf({ falls, ...size });
			const { sheet, cliff, springs, pool, told } = waterfall(form, 7);
			for (const mesh of [sheet, cliff, pool, ...(springs ? [springs] : [])]) {
				expect(mesh.position.every(Number.isFinite)).toBe(true);
				expect(mesh.index.length).toBeGreaterThan(0);
				expect(mesh.position.length / 3).toBeLessThan(400_000);
			}
			expect(told.seconds).toBeGreaterThan(0.2);
			expect(told.deep).toBeGreaterThan(0);
		}
	},
);

test("springs come out of the cliff on both sides of the lip, in threads, with as much water as is asked for", () => {
	for (const name of ["shiraito", "kegon"] as const) {
		const form: WaterfallForm = waterfallKinds[name];
		const { seeps, springs } = waterfall(form, 7);
		const most = Math.max(...seeps.map(({ hard }) => hard));
		const wet = seeps.filter(({ hard }) => hard > most * 0.1);
		expect(wet.length / seeps.length).toBeWithin(0.3, 0.85);
		const x = seeps.map((it) => it.x);
		expect(Math.min(...x)).toBeLessThan(form.lip[0]![0] - 15);
		expect(Math.max(...x)).toBeGreaterThan(form.lip.at(-1)![0] + 15);
		const highest = springs!.position.reduce(
			(top, v, i) => (i % 3 === 1 ? Math.max(top, v) : top),
			0,
		);
		expect(highest).toBeLessThan(form.high - form.springs!.below * 0.5);
	}
	expect(waterfall(horseshoe, 7).springs).toBeUndefined();
});

test("water that spreads over rock is wider at its foot by as much as is asked for, and lies on that", () => {
	const form = waterfallKinds.fukuroda;
	const { foot, sheet } = waterfall(form, 7);
	const lip = Math.hypot(
		form.lip.at(-1)![0] - form.lip[0]![0],
		form.lip.at(-1)![1] - form.lip[0]![1],
	);
	const [a, b] = [foot[0]!, foot.at(-1)!];
	expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(
		lip + form.fan * form.high * 0.9,
	);
	const { data } = sheet.extra.state!;
	const touches = Array.from(data).filter((_, i) => i % 4 === 3);
	expect(touches.filter((v) => v > 0.5).length).toBeGreaterThan(
		touches.length * 0.3,
	);
});

test("what is cut into the lip carries the water there, and the more of it the less water there is", () => {
	const { nachi } = waterfallKinds;
	const { foot } = waterfall({ ...nachi, flow: 1 }, 7);
	const wide = foot.at(-1)!.u;
	const cut = foot.filter(({ u }) =>
		nachi.notches.some(([at, broad]) => Math.abs(u - at * wide) < broad * 0.6),
	);
	const sum = (all: typeof foot) => all.reduce((s, { hard }) => s + hard, 0);
	expect(sum(cut) / sum(foot)).toBeGreaterThan(0.9);
});

test("springs beside a fall of any size are drawn, and as long as they are asked for", () => {
	const { kegon, shiraito } = waterfallKinds;
	for (const flow of [30, 200])
		expect(waterfall({ ...kegon, flow }, 7).seeps.length).toBeGreaterThan(20);
	for (const more of [2, 3]) {
		const wide = sizeOf(shiraito).wide * more;
		const { seeps } = waterfall(fitted(shiraito, { wide }), 7);
		expect(seeps.at(-1)!.u / wide).toBeWithin(0.93, 1.07);
	}
	expect(() =>
		waterfall({ ...kegon, springs: { ...kegon.springs!, over: [900, 10] } }, 7),
	).toThrow("springs.over");
});

test("a heap of fallen rock lies under the water that runs over it", () => {
	for (const name of ["american", "harajiri", "shiraito", "nachi"] as const) {
		const form: WaterfallForm = waterfallKinds[name];
		const { cliff, edge } = waterfall(form, 7);
		const wet = edge.filter(({ on }) => on);
		const middle = wet[wet.length >> 1]!;
		let furthest = 0;
		for (let i = 0; i < cliff.position.length; i += 3) {
			const [x, y, z] = [0, 1, 2].map((k) => cliff.position[i + k]!) as [
				number,
				number,
				number,
			];
			const [dx, dz] = [x - middle.x, z - middle.z];
			if (Math.abs(dx * middle.nz - dz * middle.nx) > form.high * 0.2) continue;
			if (y > -0.5 && y < form.talus * 0.3)
				furthest = Math.max(furthest, dx * middle.nx + dz * middle.nz);
		}
		expect(furthest).toBeGreaterThan(form.talus * 0.8);
	}
});

test.each(names.filter((name) => name !== "horseshoe"))(
	"all of %s is in the picture of all of it, however large it is",
	(falls) => {
		for (const size of [{ width: 1, height: 1, flow: 1 }, ...ends]) {
			const { ends: places, valley } = layoutOf({ falls, ...size });
			const { eye, to, fov } = waterfallStages.waterfall.as!({
				falls,
				...size,
			}).shots["all-the-fall"]!;
			const [dx, dy, dz] = [0, 1, 2].map((k) => to[k]! - eye[k]!) as [
				number,
				number,
				number,
			];
			const [level, long] = [Math.hypot(dx, dz), Math.hypot(dx, dy, dz)];
			const half = Math.tan((fov * Math.PI) / 360);
			for (const [x, y, z] of places) {
				const [a, b, c] = [x - eye[0], y - valley!.up - eye[1], z - eye[2]];
				const away = (a * dx + b * dy + c * dz) / long;
				const ahead = (a * dx + c * dz) / level;
				expect(away).toBeGreaterThan(0);
				expect(Math.abs(b * level - ahead * dy) / long / away).toBeLessThan(
					half,
				);
				expect(Math.abs(a * dz - c * dx) / level / away).toBeLessThan(
					(half * 16) / 9,
				);
			}
		}
	},
);

test("water that gathers on its way down runs where that is asked for, and keeps its order", () => {
	const gathers = [
		{
			from: 5,
			to: 20,
			into: [
				[0.1, 0.2],
				[0.8, 0.3],
			],
		},
	] as const;
	const shares = Array.from({ length: 41 }, (_, i) => i / 40);
	const at = (down: number) =>
		shares.map((share) => gathered({ gathers }, share, down));
	expect(at(0)).toEqual(shares);
	expect(at(40)).toEqual(shares);
	const within = at(12);
	for (const own of within)
		expect(
			gathers[0].into.some(
				([middle, wide]) => Math.abs(own - middle) <= wide / 2 + 1e-9,
			),
		).toBe(true);
	expect(within).toEqual(within.toSorted((a, b) => a - b));
});

test("a narrow fall does not cross itself on its way down", () => {
	for (const name of ["ribbon", "kegon", "steps", "garden"] as const) {
		const { sheet, foot } = waterfall(waterfallKinds[name], 7);
		const [first, last] = [foot[0]!, foot.at(-1)!];
		const [dx, dz] = [last.x - first.x, last.z - first.z];
		const { data: water } = sheet.extra.water!;
		const rows = water.findIndex((u, i) => i % 4 === 0 && u !== water[0]) / 4;
		const { position } = sheet;
		for (let k = 0; (k + rows) * 3 < position.length; k++) {
			// (What lies on dry rock is not drawn.)
			const [one, next] = [k, k + rows].map((n) => water[n * 4 + 3]! > 0);
			if (water[k * 4 + 1]! < 0 || !one || !next) continue;
			const [a, b] = [k * 3, (k + rows) * 3];
			const along =
				(position[b]! - position[a]!) * dx +
				(position[b + 2]! - position[a + 2]!) * dz;
			expect(along).toBeGreaterThan(0);
		}
	}
});

test("the edges of what falls are told of, and all between them lies further in", () => {
	const { sheet } = waterfall(waterfallKinds.nachi, 7);
	const { data: side } = sheet.extra.side!;
	expect(Math.min(...side)).toBe(0);
	expect(Math.max(...side)).toBeGreaterThan(1);
	expect(side.every(Number.isFinite)).toBe(true);
});

test("bushes take hold on the cliff where no water runs", () => {
	for (const name of ["fukuroda", "ryuzu", "shiraito"] as const) {
		const falls = waterfall(waterfallKinds[name], 7);
		const rests = falls.rests(2.6);
		expect(rests.length).toBeGreaterThan(20);
		const { position, extra } = falls.sheet;
		const { data: water } = extra.water!;
		let nearest = Infinity;
		for (let k = 0; k * 3 < position.length; k += 7) {
			// (The river lies behind the edge.)
			if (water[k * 4 + 1]! < 0 || !(water[k * 4 + 3]! > 0)) continue;
			for (const { x, y, z } of rests)
				nearest = Math.min(
					nearest,
					Math.hypot(
						position[k * 3]! - x,
						position[k * 3 + 1]! - y,
						position[k * 3 + 2]! - z,
					),
				);
		}
		expect(nearest).toBeGreaterThan(0.5);
		// And on the rock as it is, whose face is not where its line is: a bush would hang in the air before it.
		const { position: rock } = falls.cliff;
		const off = rests
			.map(({ x, y, z }) => {
				let least = Infinity;
				for (let i = 0; i < rock.length; i += 3)
					least = Math.min(
						least,
						Math.hypot(rock[i]! - x, rock[i + 1]! - y, rock[i + 2]! - z),
					);
				return least;
			})
			.toSorted((a, b) => a - b);
		expect(off[Math.floor(off.length * 0.9)]!).toBeLessThan(1.4);
	}
	expect(waterfall(horseshoe, 7).rests(2.6)).toEqual([]);
});

test("a long heap has no more fallen rocks than can be drawn", () => {
	for (const name of ["american", "harajiri", "shiraito"] as const) {
		const form: WaterfallForm = waterfallKinds[name];
		const { fallen } = waterfall(
			fitted(form, { wide: sizeOf(form).wide * 2 }),
			7,
		);
		expect(fallen.length).toBeWithin(130, 1500);
	}
});

test.each(names.filter((name) => name !== "horseshoe"))(
	"before %s one stands on level ground in a valley, and its stream goes down out of the pool",
	(falls) => {
		for (const size of [
			{ width: 1, height: 1, flow: 1 },
			ends[0]!,
			ends.at(-1)!,
			// (Where the fall is high for how wide it is, or the stream broad for how far off it is.)
			{ width: 1, height: height.most, flow: 1 },
			{ width: width.least, height: height.least, flow: flow.most },
		]) {
			const { valley, up } = siteOf({ falls, ...size });
			for (let x = -6; x <= 6; x += 1.5)
				for (let z = -5; z <= 9; z += 1.75) {
					expect(valley!.groundAt(x, z)).toBe(0);
					// And that is what is drawn there: neither pool nor stream has taken it.
					const { y, off } = valley!.placeAt(x, z);
					expect(off).toBeGreaterThan(1);
					expect(y).toBeCloseTo(0, 6);
				}
			const levels = valley!.stream().map(({ level }) => level);
			expect(levels[0]!).toBeCloseTo(-up, 1);
			for (const [i, level] of levels.entries())
				if (i) expect(level).toBeLessThanOrEqual(levels[i - 1]! + 1e-9);
			// Its bed lies under it.
			for (const { x, z, level } of valley!.stream().slice(4, 60))
				if (z < 40) expect(valley!.groundAt(x, z)).toBeLessThan(level + 0.05);
		}
	},
);

test("the more comes down on a metre of the foot, and from the higher, the more spray there is", () => {
	const count = (name: WaterfallName, more: Partial<WaterfallForm> = {}) =>
		waterfall({ ...waterfallKinds[name], ...more }, 7).spray;
	const thick = (all: ReturnType<typeof count>, how: string) =>
		mean(all.filter((it) => it.how === how).map((it) => it.thick));
	const { kegon } = waterfallKinds;
	const [much, little] = [
		count("kegon"),
		count("kegon", { flow: kegon.flow * 0.1 }),
	];
	expect(thick(much, "bank")).toBeGreaterThan(thick(little, "bank"));
	expect(new Set(much.map(({ how }) => how))).toEqual(
		new Set(["jet", "wisp", "bank", "veil"]),
	);
	// Where the air is still over a garden's pool nothing rises over the fall.
	expect(count("garden").some(({ how }) => how === "veil")).toBe(false);
	// Only where a great fall comes round from three sides its mist stands over it.
	const tops = (name: WaterfallName) =>
		Math.max(
			...count(name)
				.filter(({ how }) => how === "veil")
				.map(({ fast, lasts }) => fast[1] * lasts),
		) / waterfallKinds[name].high;
	expect(tops("horseshoe")).toBeGreaterThan(2);
	expect(tops("american")).toBeLessThan(1);
	// What is thrown up comes down again, and mist creeps away from the fall.
	const jets = much.filter(({ how }) => how === "jet");
	expect(jets.every(({ fast }) => fast[1] > 0)).toBe(true);
});

test("the pictures of torn water and of mist go on over their edges, and are the same each time", () => {
	const SIZE = 64;
	for (const make of [tornPicture, veilPicture]) {
		const { size, data } = make(SIZE, 7);
		expect(size).toBe(SIZE);
		expect(data).toEqual(make(SIZE, 7).data);
		expect(data).not.toEqual(make(SIZE, 8).data);
		for (const channel of [0, 1, 2]) {
			const at = (i: number, j: number) =>
				data[((j % SIZE) * SIZE + (i % SIZE)) * 4 + channel]!;
			/** How much two neighbours differ, from line `k` to the next. */
			const steps = (across: boolean) =>
				Array.from({ length: SIZE }, (_, k) =>
					mean(
						Array.from({ length: SIZE }, (_, m) =>
							across
								? Math.abs(at(k + 1, m) - at(k, m))
								: Math.abs(at(m, k + 1) - at(m, k)),
						),
					),
				);
			for (const across of [true, false]) {
				const all = steps(across);
				// (The last of them goes from one edge to the other.)
				expect(all.at(-1)!).toBeLessThan(1.7 * Math.max(...all.slice(0, -1)));
				expect(all.at(-1)!).toBeLessThan(3 * mean(all));
			}
		}
	}
});

test("the water alone is the same water, wherever it is put and whichever way it falls there", () => {
	const form = waterfallKinds.garden;
	const own = waterfall(form, 3);
	const here = whole(waterAt(form, 3, { x: 0, z: 0, turn: 0 }));
	expect(here.sheet.index).toEqual(own.sheet.index);
	expect(here.pool).toEqual(own.pool);
	expect(here.spray).toEqual(own.spray);
	// (But at both ends of its lip it does not climb the rock, which may not be there.)
	const lower = here.sheet.position.map((v, i) => own.sheet.position[i]! - v);
	expect(Math.min(...lower)).toBe(0);
	expect(Math.max(...lower)).toBeGreaterThan(0.02);
	expect(Math.max(...lower)).toBeLessThan(own.level - form.high);
	const [x, z, turn] = [40, -7, 0.9];
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const there = whole(waterAt(form, 3, { x, z, turn }));
	/** Where something of the first is to be now, along x and z. */
	const now = (a: number, b: number) => [a * c + b * s, b * c - a * s] as const;
	const off: number[] = [];
	for (const name of ["sheet", "behind", "pool"] as const) {
		const [a, b] = [here[name], there[name]];
		expect(b.index).toEqual(a.index);
		for (let i = 0; i < a.position.length; i += 3) {
			const [px, pz] = now(a.position[i]!, a.position[i + 2]!);
			const [nx, nz] = now(a.normal[i]!, a.normal[i + 2]!);
			off.push(
				Math.abs(px + x - b.position[i]!),
				Math.abs(a.position[i + 1]! - b.position[i + 1]!),
				Math.abs(pz + z - b.position[i + 2]!),
				Math.abs(nx - b.normal[i]!),
				Math.abs(nz - b.normal[i + 2]!),
			);
		}
	}
	// What lies on the pool goes on with it; how white that is and how far off stays.
	const [a, b] = [here.pool.extra.water!.data, there.pool.extra.water!.data];
	for (let i = 0; i < a.length; i += 4) {
		const [wx, wz] = now(a[i]!, a[i + 1]!);
		off.push(Math.abs(wx - b[i]!), Math.abs(wz - b[i + 1]!));
		off.push(Math.abs(a[i + 2]! - b[i + 2]!), Math.abs(a[i + 3]! - b[i + 3]!));
	}
	expect(Math.max(...off)).toBeLessThan(1e-4);
	// It falls towards `turn`, from +z on towards +x.
	const out = there.foot[there.foot.length >> 1]!;
	expect((out.x - x) * s + (out.z - z) * c).toBeGreaterThan(0);
	expect(there.spray.length).toBe(here.spray.length);
	expect(there.told).toEqual(here.told);
});

test("rocks that have fallen are of the shapes that all rocks here come in", () => {
	const { fallen } = waterfall(waterfallKinds.american, 7);
	expect(fallen.length).toBeGreaterThan(50);
	for (const { shape, width, at } of fallen) {
		expect(shape).toBeGreaterThanOrEqual(0);
		expect(shape).toBeLessThan(7);
		expect(width).toBeGreaterThan(0);
		expect(at.every(Number.isFinite)).toBe(true);
	}
});

test("the pool goes on under the cliff beyond where the last of the water comes down, on either side", () => {
	for (const name of ["horseshoe", "american", "nabegataki"] as const) {
		const form = waterfallKinds[name];
		const { foot, pool } = waterfall(form, 7);
		const wet = foot.filter(({ hard }) => hard > 0);
		for (const [end, next] of [
			[wet[0]!, wet[4]!],
			[wet.at(-1)!, wet.at(-5)!],
		] as const) {
			const [dx, dz] = [end.x - next.x, end.z - next.z];
			const long = Math.hypot(dx, dz);
			const [aside, behind] = [form.pool * 0.35, form.pool * 0.2];
			const x = end.x + (dx / long) * aside - end.nx * behind;
			const z = end.z + (dz / long) * aside - end.nz * behind;
			const covered = Array.from(
				{ length: pool.index.length / 3 },
				(_, i) => i,
			).some((i) => {
				const [a, b, c] = [0, 1, 2].map((k) => {
					const at = pool.index[i * 3 + k]! * 3;
					return [pool.position[at]!, pool.position[at + 2]!] as const;
				}) as [Flat, Flat, Flat];
				const sides = [turn(a, b), turn(b, c), turn(c, a)];
				return sides.every((it) => it >= 0) || sides.every((it) => it <= 0);
				function turn([ax, az]: Flat, [bx, bz]: Flat) {
					return (bx - ax) * (z - az) - (bz - az) * (x - ax);
				}
			});
			expect(covered, `${name} ${x.toFixed(1)} ${z.toFixed(1)}`).toBe(true);
		}
	}
});
type Flat = readonly [number, number];
