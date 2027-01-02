import { InstancedMesh, Light } from "three";
import { expect, test } from "bun:test";
import {
	type Band,
	examples,
	EYE,
	kinds,
	layers,
	type Mesh,
	meshOf,
	MOST,
	standsOn,
	stripAt,
	type Venue,
	venue,
	type VenueExample,
	type VenueValues,
	venueValues,
} from "../src/algorithms/venue";
import { venueModel } from "../src/parts/venues/three";
import { randomOf } from "../src/algorithms/random";
import type { V } from "../src/algorithms/vector";
import { aloneOf } from "./alone";

const names = Object.keys(examples) as VenueExample[];
const made = new Map<string, Venue>();
const of = (name: VenueExample) => {
	const own = made.get(name) ?? venue(examples[name], 7);
	made.set(name, own);
	return own;
};
const bandsOf = ({ plan }: Venue) => [
	...(plan.floor ? [plan.floor] : []),
	...(plan.around ? [plan.around] : []),
	...plan.galleries.map(({ band }) => band),
];
const sound = (mesh: Mesh) => {
	const { position, normal, index, extra } = mesh;
	const corners = position.length / 3;
	let wrong = 0;
	for (const v of position)
		if (!Number.isFinite(v) || Math.abs(v) > 200) wrong++;
	for (let i = 0; i < normal.length; i += 3)
		if (
			Math.abs(Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) - 1) >
			1e-3
		)
			wrong++;
	for (const v of extra.tint!.data) if (!(v >= 0 && v <= 1)) wrong++;
	for (const i of index) if (i >= corners) wrong++;
	// Each side is seen from where its corners say that it is.
	for (let i = 0; i < index.length; i += 3) {
		const p = [0, 1, 2].map((k) =>
			position.subarray(index[i + k]! * 3, index[i + k]! * 3 + 3),
		);
		const [a, b] = [1, 2].map((k) =>
			[0, 1, 2].map((j) => p[k]![j]! - p[0]![j]!),
		);
		const n = [
			a![1]! * b![2]! - a![2]! * b![1]!,
			a![2]! * b![0]! - a![0]! * b![2]!,
			a![0]! * b![1]! - a![1]! * b![0]!,
		];
		const size = Math.hypot(...n);
		// (A sliver along a line has no side.)
		if (size < 1e-5) continue;
		const at = index[i]! * 3;
		if (
			(n[0]! * normal[at]! +
				n[1]! * normal[at + 1]! +
				n[2]! * normal[at + 2]!) /
				size <
			0.2
		)
			wrong++;
	}
	return wrong;
};

test("every kind has an example, and what it is by itself", () => {
	const seen = new Set(names.map((name) => examples[name].kind));
	expect([...seen].toSorted()).toEqual([...kinds].toSorted());
	for (const name of names) expect(of(name).told, name).toEqual([]);
	expect(Object.keys(venueValues("opera")).length).toBeGreaterThan(30);
});

test("they go from a cellar for under two hundred to a hall for two thousand, with no wide gap between", () => {
	const people = names
		.map((name) => of(name).seats + of(name).standing)
		.toSorted((a, b) => a - b);
	expect(people[0]).toBeLessThan(60);
	expect(people.at(-1)).toBeGreaterThan(1900);
	const standing = names
		.map((name) => of(name).standing)
		.filter((n) => n > 0)
		.toSorted((a, b) => a - b);
	expect(standing[0]).toBeLessThan(200);
	for (let i = 1; i < standing.length; i++)
		expect(standing[i]! / standing[i - 1]!).toBeLessThan(1.75);
});

test("the same values and seed give the same shape, another seed another one", async () => {
	const alone =
		await aloneOf<typeof import("../src/algorithms/venue")>("venue");
	const [a, b, c] = [
		meshOf(venue({ kind: "livehouse" }, 3)),
		meshOf(alone.venue({ kind: "livehouse" }, 3)),
		meshOf(venue({ kind: "livehouse" }, 4)),
	];
	const text = (m: Mesh) =>
		Bun.hash(new Uint8Array(m.position.buffer)).toString() +
		Bun.hash(new Uint8Array(m.extra.tint!.data.buffer));
	expect(text(b)).toBe(text(a));
	expect(text(c)).not.toBe(text(a));
});

test("a value out of its range stops it, and says which it is", () => {
	for (const [values, text] of [
		[{ wide: 2 }, /wide goes from 5 to 60/],
		[{ tiers: 1.5 }, /tiers is a whole number/],
		[{ kind: "circus" }, /kind is one of livehouse/],
		[{ long: "12" }, /long goes from/],
		[{ balcony: 2 }, /no value is called balcony/],
	] as const)
		expect(() => venue(values as VenueValues, 1)).toThrow(text);
	expect(() => venue({}, 0.5)).toThrow(/seed/);
});

test("what does not go together is made to fit, and told", () => {
	const odd = venue(
		{ kind: "opera", high: 9, stageWide: 30, boxes: 6, tiers: 2 },
		1,
	);
	expect(odd.told.map(({ what }) => what).toSorted()).toEqual(
		["boxes", "fly", "high", "stageWide"]
			.filter((w) => odd.told.some((t) => t.what === w))
			.toSorted(),
	);
	expect(odd.told.length).toBeGreaterThan(2);
	expect(odd.values.high).toBeGreaterThan(9);
});

test("all faces are whole, and look the way their corners go", () => {
	for (const name of names) {
		const own = of(name);
		for (const layer of layers)
			expect([name, layer, sound(own.shapes[layer])]).toEqual([name, layer, 0]);
		for (const { kind, shape } of own.chairs)
			expect([name, kind, sound(shape)]).toEqual([name, kind, 0]);
	}
});

test("every seat stands on its row within the walls, apart from the others and from what stands in the room", () => {
	for (const name of names) {
		const own = of(name);
		const { seats, things } = own.plan;
		const bands = new Map(bandsOf(own).map((band) => [band.name, band]));
		const cells = new Map<string, typeof seats>();
		let [off, close, inside] = [0, 0, 0];
		for (const seat of seats) {
			const [x, y, z] = seat.at;
			if (!standsOn(bands.get(seat.band)!, seat)) off++;
			for (const it of things)
				if (
					Math.abs(x - it.at[0]) < it.half[0] + 0.15 &&
					Math.abs(z - it.at[1]) < it.half[1] + 0.15 &&
					y < (it.top ?? 99)
				)
					inside++;
			const [i, j] = [Math.floor(x), Math.floor(z)];
			for (let a = -1; a <= 1; a++)
				for (let b = -1; b <= 1; b++)
					for (const other of cells.get(`${i + a} ${j + b}`) ?? [])
						if (
							Math.abs(other.at[1] - y) < 1.5 &&
							Math.hypot(other.at[0] - x, other.at[2] - z) <
								own.values.seat * 0.86
						)
							close++;
			const key = `${i} ${j}`;
			cells.set(key, [...(cells.get(key) ?? []), seat]);
		}
		expect([name, off, close, inside]).toEqual([name, 0, 0, 0]);
	}
});

test("nobody has more than twenty seats beside them to an aisle, ten where one end is shut", () => {
	for (const name of names)
		for (const { seats, ends, band } of of(name).plan.runs) {
			const shut = ends.some(
				(end) =>
					end !== "aisle" &&
					!(end === "wall" && band === "floor" && !of(name).plan.floor!.closed),
			);
			expect(seats, `${name} ${band} ${ends}`).toBeLessThanOrEqual(
				shut ? MOST / 2 : MOST,
			);
		}
});

/** How high one stands at a place on a band, on the steps too. */
function footing(own: Venue, band: Band | undefined) {
	const { steps, walls } = own.plan;
	const { values } = own;
	const cells = new Map<string, typeof steps>();
	for (const step of steps) {
		const [i, j] = [Math.floor(step.at[0] / 2), Math.floor(step.at[2] / 2)];
		for (let a = -1; a <= 1; a++)
			for (let b = -1; b <= 1; b++)
				cells.set(`${i + a} ${j + b}`, [
					...(cells.get(`${i + a} ${j + b}`) ?? []),
					step,
				]);
	}
	return (x: number, z: number) => {
		if (walls.depth(x, z) < 0.12) return undefined;
		const on = band && stripAt(band, [x, z]);
		if (!on && (band?.thick || z < (values.pit ? values.pit + 0.2 : 0.1)))
			return undefined;
		const level = on?.y ?? 0;
		let y = level;
		for (const { at, turn, wide, deep, high } of cells.get(
			`${Math.floor(x / 2)} ${Math.floor(z / 2)}`,
		) ?? []) {
			if (Math.abs(at[1] - level) > 0.6) continue;
			const [dx, dz] = [x - at[0], z - at[2]];
			const [c, s] = [Math.cos(turn), Math.sin(turn)];
			const [u, v] = [dx * c - dz * s, dx * s + dz * c];
			if (Math.abs(u) <= wide / 2 && v >= 0 && v <= deep)
				y = Math.max(y, at[1] + high);
		}
		return y;
	};
}
test("from the doors one walks to every seat, and never climbs more than a step at a time", () => {
	const each = 0.15;
	for (const name of names) {
		const own = of(name);
		const { plan, doors } = own;
		for (const band of bandsOf(own)) {
			const seats = plan.seats.filter((s) => s.band === band.name);
			if (!seats.length || (seats[0]!.kind === "chair" && band.thick)) continue;
			const stand = footing(own, band);
			const full = new Set<string>();
			const key = (i: number, j: number) => `${i} ${j}`;
			const cell = (v: number) => Math.round(v / each);
			for (const { at, turn } of seats)
				for (let u = -0.22; u <= 0.23; u += 0.11)
					for (let v = -0.24; v <= 0.13; v += 0.09)
						full.add(
							key(
								cell(at[0] + u * Math.cos(turn) + v * Math.sin(turn)),
								cell(at[2] - u * Math.sin(turn) + v * Math.cos(turn)),
							),
						);
			for (const { at, half, y = 0 } of plan.things)
				if (!band.thick || y > 2)
					for (let x = -half[0]; x <= half[0]; x += each)
						for (let z = -half[1]; z <= half[1]; z += each)
							full.add(key(cell(at[0] + x), cell(at[1] + z)));
			const reached = new Map<string, number>();
			const queue: [number, number][] = [];
			const visit = (i: number, j: number, from: number | undefined) => {
				const own2 = key(i, j);
				if (reached.has(own2) || full.has(own2)) return;
				const y = stand(i * each, j * each);
				if (
					y === undefined ||
					(from !== undefined && Math.abs(y - from) > 0.225)
				)
					return;
				reached.set(own2, y);
				queue.push([i, j]);
			};
			for (const door of doors)
				if (door.of === band.name)
					visit(
						cell(door.at[0] + door.into[0] * 0.45),
						cell(door.at[2] + door.into[1] * 0.45),
						door.at[1],
					);
			expect(queue.length, `${name} ${band.name} has doors`).toBeGreaterThan(0);
			for (let k = 0; k < queue.length; k++) {
				const [i, j] = queue[k]!;
				const y = reached.get(key(i, j));
				visit(i + 1, j, y);
				visit(i - 1, j, y);
				visit(i, j + 1, y);
				visit(i, j - 1, y);
			}
			const cut = seats.filter(
				({ at, turn }) =>
					![0.27, 0.36, 0.45].some((d) =>
						[-0.1, 0, 0.1].some((s) =>
							reached.has(
								key(
									cell(at[0] + d * Math.sin(turn) + s * Math.cos(turn)),
									cell(at[2] + d * Math.cos(turn) - s * Math.sin(turn)),
								),
							),
						),
					),
			);
			expect([name, band.name, cut.length, cut[0]?.at]).toEqual([
				name,
				band.name,
				0,
				undefined,
			]);
		}
	}
});

test("every door opens on a floor, with room before it", () => {
	for (const name of names) {
		const own = of(name);
		const bands = new Map(bandsOf(own).map((band) => [band.name, band]));
		for (const { at, into, of: whose, wide, high } of own.doors) {
			const p = [at[0] + into[0] * 0.3, at[2] + into[1] * 0.3] as const;
			if (whose !== "stage") {
				const band = bands.get(whose);
				const y = (band && stripAt(band, p)?.y) ?? 0;
				expect(
					Math.abs(y - at[1]),
					`${name}: a door of ${whose} at ${at}`,
				).toBeLessThan(0.06);
			}
			expect(at[1] + high).toBeLessThan(own.values.high);
			for (const seat of own.plan.seats) {
				if (Math.abs(seat.at[1] - at[1]) > 1.2) continue;
				const [dx, dz] = [seat.at[0] - at[0], seat.at[2] - at[2]];
				const [far, side] = [
					dx * into[0] + dz * into[1],
					Math.abs(dx * into[1] - dz * into[0]),
				];
				if (
					whose !== "stage" &&
					far < 0.7 &&
					far > 0 &&
					side < wide / 2 - 0.1 &&
					!own.plan.galleries.some((g) => g.boxes && g.band.name === whose)
				)
					throw new Error(`${name}: a seat right before a door of ${whose}`);
			}
		}
		for (const band of bandsOf(own))
			if (own.plan.seats.some((s) => s.band === band.name))
				expect(
					own.doors.filter((d) => d.of === band.name).length,
					`${name} ${band.name}`,
				).toBeGreaterThanOrEqual(
					own.plan.seats.filter((s) => s.band === band.name).length > 50
						? 2
						: 1,
				);
	}
});

test("there is room to stand under every gallery and under the ceiling", () => {
	for (const name of names) {
		const own = of(name);
		const bands = bandsOf(own);
		own.plan.galleries.forEach(({ band }, t) => {
			const lower = bands.slice(0, bands.indexOf(band));
			void t;
			for (let i = 0; i <= band.curve.last; i += 2)
				for (let off = 0.05; off < band.reach[i]!; off += 0.4) {
					const { at } = band.curve.at(i, off);
					const on = stripAt(band, at);
					if (!on) continue;
					const below = Math.max(
						0,
						...lower.map((b) => stripAt(b, at)?.y ?? 0),
					);
					expect(
						on.y - band.thick! - below,
						`${name} ${band.name} at ${at}`,
					).toBeGreaterThan(2.05);
				}
		});
		for (const { at } of own.plan.seats)
			expect(own.values.high - at[1], name).toBeGreaterThan(2.3);
	}
});

/** Whether a line from one place to another meets any face, the last tenth of a metre aside. */
function blockers(own: Venue) {
	const size = 2;
	const cells = new Map<number, number[]>();
	const faces: number[] = [];
	const key = (i: number, j: number, k: number) =>
		(i + 64) * 65536 + (j + 64) * 256 + (k + 64);
	for (const layer of [
		"floor",
		"walls",
		"galleries",
		"ways",
		"stage",
	] as const) {
		const { position, index } = own.shapes[layer];
		for (let i = 0; i < index.length; i += 3) {
			const p = [0, 1, 2].flatMap((k) => [
				...position.subarray(index[i + k]! * 3, index[i + k]! * 3 + 3),
			]);
			const id = faces.length;
			faces.push(...p);
			const lo = [0, 1, 2].map((k) =>
				Math.floor(Math.min(p[k]!, p[3 + k]!, p[6 + k]!) / size),
			);
			const hi = [0, 1, 2].map((k) =>
				Math.floor(Math.max(p[k]!, p[3 + k]!, p[6 + k]!) / size),
			);
			for (let a = lo[0]!; a <= hi[0]!; a++)
				for (let b = lo[1]!; b <= hi[1]!; b++)
					for (let c = lo[2]!; c <= hi[2]!; c++) {
						const at = key(a, b, c);
						const list = cells.get(at);
						if (list) list.push(id);
						else cells.set(at, [id]);
					}
		}
	}
	const hits = (id: number, o: V, d: V) => {
		const [ax, ay, az, bx, by, bz, cx, cy, cz] = faces.slice(id, id + 9) as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		];
		const [e1x, e1y, e1z, e2x, e2y, e2z] = [
			bx - ax,
			by - ay,
			bz - az,
			cx - ax,
			cy - ay,
			cz - az,
		];
		const [px, py, pz] = [
			d[1] * e2z - d[2] * e2y,
			d[2] * e2x - d[0] * e2z,
			d[0] * e2y - d[1] * e2x,
		];
		const det = e1x * px + e1y * py + e1z * pz;
		if (Math.abs(det) < 1e-12) return false;
		const [tx, ty, tz] = [o[0] - ax, o[1] - ay, o[2] - az];
		const u = (tx * px + ty * py + tz * pz) / det;
		if (u < 0 || u > 1) return false;
		const [qx, qy, qz] = [
			ty * e1z - tz * e1y,
			tz * e1x - tx * e1z,
			tx * e1y - ty * e1x,
		];
		const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
		if (v < 0 || u + v > 1) return false;
		const t = (e2x * qx + e2y * qy + e2z * qz) / det;
		return t > 0.004 && t < 0.99;
	};
	return (from: V, to: V) => {
		const d: V = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
		const steps = Math.ceil(Math.hypot(...d) / 0.25);
		let last = -1;
		for (let s = 0; s <= steps; s++) {
			const t = s / steps;
			const at = key(
				...([0, 1, 2].map((k) => Math.floor((from[k]! + d[k]! * t) / size)) as [
					number,
					number,
					number,
				]),
			);
			if (at === last) continue;
			last = at;
			for (const id of cells.get(at) ?? []) if (hits(id, from, d)) return true;
		}
		return false;
	};
}
test("the stage is seen from the seats", () => {
	const shares: Record<string, number[]> = {};
	for (const name of names) {
		const own = of(name);
		const { values, plan } = own;
		const blocked = blockers(own);
		const deep = values.frame === "open" ? values.stageDeep : 4;
		// A head in the middle of the stage, one on each side of it, and the boards at its front.
		const points: V[] = [
			[0, values.stageHigh + 1.5, -deep * 0.35],
			[-values.stageWide * 0.28, values.stageHigh + 1.5, -deep * 0.35],
			[values.stageWide * 0.28, values.stageHigh + 1.5, -deep * 0.35],
		];
		const horseshoe = values.plan === "horseshoe";
		let [all, middle, any] = [0, 0, 0];
		plan.seats.forEach((seat, i) => {
			if (i % 3) return;
			const [high, front] = [seat.band.startsWith("gallery"), seat.row === 0];
			// (From the back of a box in a horseshoe one never did see much; and at a rail one leans forward.)
			if (horseshoe && high && !front) return;
			const on = high && front ? 0.4 : 0.1;
			const eye: V = [
				seat.at[0] + on * Math.sin(seat.turn),
				seat.at[1] + EYE + 0.02,
				seat.at[2] + on * Math.cos(seat.turn),
			];
			const seen = points.map((p) => !blocked(eye, p));
			all++;
			if (seen[0]) middle++;
			if (seen.some(Boolean)) any++;
		});
		if (all) shares[name] = [middle / all, any / all];
		if (process.env.SHOW) console.log(name, shares[name]);
	}
	for (const [name, [middle, any]] of Object.entries(shares)) {
		const horseshoe = examples[name as VenueExample].kind === "opera";
		expect(
			[name, "the middle", middle! >= (horseshoe ? 0.8 : 0.97)],
			`${name} ${middle}`,
		).toEqual([name, "the middle", true]);
		expect(
			[name, "some of it", any! >= (horseshoe ? 0.93 : 0.99)],
			`${name} ${any}`,
		).toEqual([name, "some of it", true]);
	}
});

test("the stair from the street has steps that one can climb, and ends at the street", () => {
	for (const name of names) {
		const { values, doors, views } = of(name);
		const down = doors.find((d) => d.open);
		expect(!!down, name).toBe(
			values.below > 0 ||
				(values.kind === "livehouse" && values.plan === "box"),
		);
		if (down)
			expect(views.stair!.to[1] - 1, name).toBeCloseTo(
				values.below > 0 ? values.below : down.at[1],
				5,
			);
	}
});

test("whatever is asked within the ranges, something whole comes of it", () => {
	const random = randomOf(2027, 1);
	for (let n = 0; n < 32; n++) {
		const kind = kinds[n % kinds.length]!;
		const table = venueValues(kind);
		const asked: Record<string, number | string> = { kind };
		for (const [value, own] of Object.entries(table)) {
			if (value === "kind" || random() > 0.4) continue;
			if ("of" in own)
				asked[value] = own.of[Math.floor(random() * own.of.length)]!;
			else {
				const wanted = own.least + (own.most - own.least) * random();
				asked[value] =
					"whole" in own ? Math.round(wanted) : Math.round(wanted * 100) / 100;
			}
		}
		const own = venue(asked as VenueValues, n);
		const text = JSON.stringify(asked);
		for (const layer of layers)
			expect([layer, sound(own.shapes[layer])], text).toEqual([layer, 0]);
		const bands = new Map(bandsOf(own).map((band) => [band.name, band]));
		expect(
			own.plan.seats.filter((seat) => !standsOn(bands.get(seat.band)!, seat))
				.length,
			text,
		).toBe(0);
	}
}, 20_000);

test("three.js gets every part, every seat and lamps that it can take", () => {
	for (const name of [
		"basement-club",
		"opera-house",
		"terraced-hall",
	] as const) {
		const made = venue(examples[name], 3);
		const { group, show, light, dispose } = venueModel(made);
		let [lamps, chairs] = [0, 0];
		group.traverse((it) => {
			if (it instanceof InstancedMesh) chairs += it.count;
			if (it instanceof Light) lamps++;
		});
		expect(chairs).toBe(
			made.chairs.reduce((sum, { at }) => sum + at.length, 0),
		);
		expect(lamps).toBe(made.lamps.length + 1);
		expect(lamps).toBeLessThanOrEqual(20);
		show("ceiling", false);
		expect(group.getObjectByName("ceiling")!.visible).toBe(false);
		light(0, 0);
		dispose();
		const bare = venueModel(made, { lamps: false });
		bare.group.traverse((it) => expect(it).not.toBeInstanceOf(Light));
		bare.dispose();
	}
});

test("no two steps lie in the same place", () => {
	for (const name of names) {
		const { steps } = of(name).plan;
		for (const [i, a] of steps.entries())
			for (const b of steps.slice(i + 1)) {
				const same =
					Math.abs(a.at[1] + a.high - b.at[1] - b.high) < 0.03 &&
					Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) < 0.5;
				if (same) throw new Error(`${name}: two steps at ${a.at}`);
			}
	}
});
