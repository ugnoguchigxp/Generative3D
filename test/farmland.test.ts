import { expect, test } from "bun:test";
import {
	cropPlant,
	ditchPlan,
	fieldArea,
	fieldBend,
	fieldPlan,
	fieldWater,
	fieldZ,
	gateWater,
	planted,
	ridgeFaces,
	sownRows,
	terracePlan,
	terraceWater,
	type DitchAsked,
	type Opening,
} from "../src/algorithms/farmland";
import { farmhouse } from "../src/algorithms/house/farmhouse";

test("a rotated paddy keeps one footprint for its soil, bank opening and water", () => {
	const field = fieldPlan({
		wide: 12,
		deep: 8,
		at: [8, 14],
		turn: Math.PI / 2,
		bed: 0.4,
		bank: { wide: 0.2, high: 0.3, slope: 1 },
		gate: { edge: "front", wide: 1, offset: 2, sill: 0.15, lift: 0.48 },
	});
	const ends = field.banks.filter(({ edge }) => edge === "front");
	expect(ends).toHaveLength(2);
	expect(ends[0]?.to[0]).toEqual([1.5, 4]);
	expect(ends[1]?.from[0]).toEqual([2.5, 4]);
	expect(field.opening?.at[0]).toBeCloseTo(12.4);
	expect(field.opening?.at[1]).toBeCloseTo(12);
	expect(field.opening?.sillY).toBeCloseTo(0.55);
	expect(fieldWater(field, 0)).toBeUndefined();
	const water = fieldWater(field, 0.12);
	expect(water).toMatchObject({
		x: 0,
		z: 0,
		y: 0.12,
	});
	expect(water?.wide).toBeCloseTo(12.24, 12);
	expect(water?.deep).toBeCloseTo(8.24, 12);
	expect(() => fieldWater(field, 0.31)).toThrow("field water depth");
});

test("density changes retain the other roots and crop growth and water leave those roots in place", () => {
	const field = fieldPlan({ wide: 9, deep: 7, bed: 0.17 });
	const rows = { kind: "rice", row: 0.28, spacing: 0.34 } as const;
	const bare = planted(field, { ...rows, density: 0 }, 96);
	const full = planted(field, { ...rows, density: 1 }, 96);
	const sparse = planted(field, { ...rows, density: 0.48 }, 96);
	expect(bare.sites).toHaveLength(0);
	expect(full.sites).toHaveLength(640);
	expect(sparse.sites.length).toBeGreaterThan(250);
	expect(sparse.sites.length).toBeLessThan(360);
	expect(full.sites).toEqual(expect.arrayContaining(sparse.sites));
	expect(
		planted(field, { ...rows, growth: 0.1, scale: 0.6 }, 96).sites,
	).toEqual(full.sites);
	expect(
		full.sites.every(({ x, z }) => Math.abs(x) < 4.5 && Math.abs(z) < 3.5),
	).toBe(true);
	const fallow = planted(field, { kind: "fallow" }, 96);
	expect(fallow.ridge?.high).toBeGreaterThan(0);
	expect(fallow.sites).toHaveLength(0);
});

test("existing crop models use the same planting rows and can sit on top of a ridge", () => {
	const field = fieldPlan({ wide: 6, deep: 4, at: [15, -20], bed: 0.3 });
	const spacing = { row: 0.6, spacing: 0.44, density: 0.73 };
	const existing = sownRows(field, { ...spacing, high: 0.1 }, 56);
	const crop = planted(
		field,
		{ ...spacing, kind: "cane", ridge: { wide: 0.35, high: 0.1 } },
		56,
	);
	expect(existing).toEqual({ centres: crop.centres, sites: crop.sites });
	expect(existing.sites.length).toBeGreaterThan(55);
	expect(
		existing.sites.every(
			({ y, x, z }) => y === 0.1 && Math.abs(x) < 3 && Math.abs(z) < 2,
		),
	).toBe(true);
});

test("separate crop dimensions change the shape of each plant", () => {
	const rice = cropPlant(
		{ kind: "rice", form: { leafHeight: 0.22, tillers: 2 } },
		true,
	);
	const tallRice = cropPlant(
		{ kind: "rice", form: { leafHeight: 0.44, tillers: 2 } },
		true,
	);
	expect(rice.blades).toHaveLength(9);
	expect(tallRice.blades[0]!.point(1, 0)[1]).toBeCloseTo(
		2 * rice.blades[0]!.point(1, 0)[1],
	);
	const cane = cropPlant(
		{
			kind: "cane",
			form: { stalkHeight: 1.1, stalkDiameter: 0.05, stalks: 2, nodes: 8 },
		},
		true,
	);
	expect(cane.stems).toHaveLength(18);
	expect(cane.stems[0]).toMatchObject({ high: 1.1, bottom: 0.025 });
	expect(cane.blades[0]!.point(1, 0)[1]).toBeLessThan(
		cane.blades[0]!.point(0.5, 0)[1],
	);
	const sweetPotato = cropPlant(
		{
			kind: "sweet-potato",
			form: { vines: 2, vineLength: 0.45, leavesPerVine: 2 },
		},
		true,
	);
	expect(sweetPotato.blades).toHaveLength(10);
	expect(sweetPotato.blades[5]!.point(1, 0)[1]).toBeCloseTo(0);
	expect(sweetPotato.blades[2]!.point(0.35, 1)[2]).not.toBeCloseTo(
		sweetPotato.blades[2]!.point(0.35, -1)[2],
	);
});

test("both tips of a furrow meet the bed and the crown rises through a shoulder", () => {
	const faces = ridgeFaces([0], { wide: 0.64, high: 0.27 }, 3, [0.15, 0.45]);
	const profile = new Map<number, number>();
	for (let i = 0; i < faces.length; i += 3) {
		const y = faces[i + 1]!;
		const z = faces[i + 2]!;
		profile.set(z, Math.max(y, profile.get(z) ?? 0));
	}
	expect(profile.get(-1.5)).toBeCloseTo(0.001, 6);
	expect(profile.get(1.5)).toBeCloseTo(0.001, 6);
	expect(profile.get(-1.5 + 0.43 * 0.15)).toBeGreaterThan(0.06);
	expect(profile.get(1.5 - 0.43 * 0.45)).toBeGreaterThan(0.06);
	expect(profile.get(1.5 - 0.43 * 0.45)).toBeLessThan(0.14);
	expect(Math.max(...profile.values())).toBeGreaterThan(0.25);
});

test("curved rice terraces keep each bed level, with the crop following the contour and supporting slopes below", () => {
	const plan = terracePlan({
		base: 2,
		at: [5, -3],
		turn: 0.5,
		steps: [
			{ wide: 12, deep: 4, rise: 0.75, bow: 1.2 },
			{ wide: 9, deep: 3, rise: 0.5, bow: 0.8, offset: -1, finish: "stone" },
			{ wide: 8, deep: 3, rise: 1.25, finish: "stone" },
		],
	});
	expect(plan.at).toEqual([5, -3]);
	expect(plan.turn).toBe(0.5);
	expect(plan.fields.map((step) => step.bed)).toEqual([2.75, 3.25, 4.5]);
	const [lower, middle] = plan.fields;
	expect(middle!.at[1] + middle!.deep / 2).toBeLessThan(
		lower!.at[1] - lower!.deep / 2,
	);
	expect(plan.stone.length).toBeGreaterThan(0);
	expect(plan.earth.length).toBeGreaterThan(0);
	expect(fieldWater(lower!, 0)?.y).toBeUndefined();
	expect(lower!.bed + fieldWater(lower!, 0.08)!.y).toBeCloseTo(2.83);
	expect(middle!.bed + fieldWater(middle!, 0.12)!.y).toBeCloseTo(3.37);
	expect(fieldBend(lower!, 0)).toBeCloseTo(1.2);
	expect(fieldBend(lower!, 6)).toBe(0);
	const paddy = { kind: "rice", row: 0.28, spacing: 0.32 } as const;
	const curved = planted(lower!, paddy, 73).sites;
	const straight = planted({ ...lower!, bow: 0 }, paddy, 73).sites;
	for (const [i, site] of curved.entries()) {
		expect(site.x).toBe(straight[i]!.x);
		expect(site.z).toBeCloseTo(straight[i]!.z + fieldBend(lower!, site.x), 10);
	}
	expect(() =>
		terracePlan({
			steps: [
				{ wide: 5, deep: 3, rise: 0.45 },
				{ wide: 5, deep: 3, rise: 0.45, offset: 50 },
			],
		}),
	).toThrow("preceding step");
});

test("the canal's inset uses the gate's position and width with the actual depth at that reach", () => {
	const gate: Opening = {
		at: [3, -1.8],
		turn: 0,
		wide: 1.24,
		deep: 0.32,
		sillY: 0,
		lift: 0.5,
	};
	const reach: DitchAsked = {
		path: [
			[0, 0],
			[8, 0],
			[13, 3],
		],
		bankY: 0.5,
		grade: 0.02,
		wide: 1.3,
		deep: 0.5,
		slope: 0.44,
		waterDepth: 0.36,
		lining: "stone",
		inlet: { gate, segment: 0 },
	};
	const canal = ditchPlan(reach);
	const gap = canal.spans[0]!.gap!;
	expect(gap.side).toBe(-1);
	expect(gap.to.at[0] - gap.from.at[0]).toBeCloseTo(1.24);
	expect(canal.spans[0]?.to).toEqual(canal.spans[1]?.from);
	expect(canal.upstreamY).toBeCloseTo(0.3);
	expect(
		gateWater(gate, { open: 0, upstream: 0.3, downstream: 0.07 }).gap,
	).toBe(0);
	expect(
		gateWater(gate, { open: 0.5, upstream: 0.3, downstream: 0.07 }).gap,
	).toBeCloseTo(0.25);
	expect(
		gateWater(gate, { open: 1, upstream: 0.3, downstream: 0.07 }).gap,
	).toBeCloseTo(0.3);
	expect(gateWater(gate, { open: 1, upstream: -0.1, downstream: 0 }).gap).toBe(
		0,
	);
	expect(
		gateWater(gate, { open: 1, upstream: 0.09, downstream: 0.14 }).gap,
	).toBe(0);
	const dry = ditchPlan({ ...reach, bankY: 0.8, waterDepth: 0 });
	expect(dry.upstreamY).toBe(gate.sillY);
});

test("a terrace channel cuts both banks and drops from the gate to the next field", () => {
	const plan = terracePlan({
		steps: [
			{ wide: 9, deep: 4, rise: 0.56, bow: 0.8 },
			{ wide: 8, deep: 4, rise: 0.72, bow: 1, offset: -0.5 },
			{ wide: 7, deep: 3, rise: 0.6, bow: 0.9 },
		],
		channels: [
			{ upper: 2, x: 0.4 },
			{ upper: 1, x: -0.7 },
		],
	});
	for (const { upper, lower, gate, reach, supply, outlet } of plan.channels) {
		const high = plan.fields[upper]!;
		const low = plan.fields[lower]!;
		const mouth = high.banks.filter(({ edge }) => edge === "front");
		const exit = low.banks.filter(({ edge }) => edge === "back");
		expect(mouth).toHaveLength(2);
		expect(exit).toHaveLength(2);
		expect(mouth[1]!.from[0]![0] - mouth[0]!.to[0]![0]).toBeCloseTo(gate.wide);
		expect(exit[0]!.to[0]![0] - exit[1]!.from[0]![0]).toBeCloseTo(gate.wide);
		expect(supply.spans.at(-1)?.to.at).toEqual(gate.at);
		expect(reach.spans[0]?.from.at).toEqual(gate.at);
		expect(reach.spans[0]!.from.bankY - reach.deep).toBeCloseTo(gate.sillY);
		expect(reach.spans.at(-1)!.to.bankY - reach.deep).toBeCloseTo(outlet[1]);
		expect(outlet[1]).toBeLessThan(gate.sillY);
	}
});

test("adjustable gates conserve water while passing it downhill and stop at the sill or a full receiver", () => {
	const steps = Array.from({ length: 3 }, () => ({
		wide: 3,
		deep: 2,
		rise: 0.55,
	}));
	const channels = [
		{ upper: 2, lift: 0.08 },
		{ upper: 1, lift: 0.08 },
	];
	const plan = terracePlan({ steps, channels });
	const water = terraceWater(plan, [0, 0, 0.18]);
	const closed = [...water.initial];
	water.step(closed, 2, [0, 0]);
	expect(closed).toEqual(water.initial);
	const half = [...water.initial];
	const full = [...water.initial];
	water.step(half, 2, [0.5, 1]);
	water.step(full, 2, [1, 1]);
	expect(half[1]).toBeCloseTo(full[1]! * 0.5, 12);
	expect(full[0]).toBe(0);
	const total = (volumes: number[]) => volumes.reduce((sum, v) => sum + v, 0);
	for (let i = 0; i < 1600; i++) water.step(full, 1, [1, 1]);
	expect(total(full)).toBeCloseTo(total(water.initial), 12);
	const final = water.read(full, [1, 1]);
	expect(final.depths[0]).toBeGreaterThan(final.depths[1]!);
	expect(final.depths[2]).toBeCloseTo(0.018, 4);
	const filled = terraceWater(plan, [0.1, 0.22, 0.2]);
	const held = [...filled.initial];
	filled.step(held, 8, [1, 0]);
	expect(held).toEqual(filled.initial);
	const shallow = terracePlan({
		steps: steps.map((step) => ({ ...step, rise: 0.14 })),
		channels,
	});
	const backwater = terraceWater(shallow, [0.21, 0.02, 0]);
	expect(backwater.read(backwater.initial, [1, 1]).flows[1]!.rate).toBe(0);
});

test("irregular terraces can bend front and back independently at any chosen step height", () => {
	const steps = [
		{ wide: 8, deep: 4, rise: 0.04 },
		{
			wide: 8,
			deep: 4,
			rise: 0.93,
			offset: 0.7,
			bow: 0.35,
			outline: [
				[-1, 0, -0.3],
				[0, 0.8, 0.4],
				[1, -0.2, -0.2],
			] as const,
		},
	];
	const plan = terracePlan({ steps, channels: [{ upper: 1, x: 0.7 }] });
	const field = plan.fields[1]!;
	expect(plan.fields[0]!.bed).toBeCloseTo(0.04);
	expect(field.bed).toBeCloseTo(0.97);
	expect(fieldZ(field, 0, 2)).toBeCloseTo(3.15);
	expect(fieldZ(field, 0, -2)).toBeCloseTo(-1.25);
	expect(fieldZ(field, -4, 2)).toBeCloseTo(2);
	expect(fieldZ(field, 4, 2)).toBeCloseTo(1.8);
	expect(fieldArea(field)).toBeCloseTo(34.2);
	expect(terraceWater(plan, [0, 0.1]).initial[1]).toBeCloseTo(3.42);
	expect(plan.top.every(Number.isFinite)).toBe(true);
	expect(plan.channels[0]!.gate.at[1]).toBeGreaterThan(field.at[1] + 3.15);
	expect(() =>
		terracePlan({
			steps: [
				{
					...steps[0]!,
					outline: [
						[-1, -2, 2],
						[1, 0, 0],
					],
				},
			],
		}),
	).toThrow("depth at outline station");
});

test("matching curved tiers meet along their rims instead of leaving a wide shelf", () => {
	const outline = [
		[-1, 0, 0],
		[0, 2, 2],
		[1, 0, 0],
	] as const;
	const step = {
		wide: 12,
		deep: 3,
		slope: 0,
		bank: { wide: 0.15, high: 0.2, slope: 0.5 },
		outline,
	};
	const { fields, channels } = terracePlan({
		verge: 0.12,
		steps: [
			{ ...step, rise: 0.25 },
			{ ...step, rise: 0.72 },
		],
		channels: [{ upper: 1 }],
	});
	const [low, high] = fields;
	const bankRun = 2 * step.bank.high * step.bank.slope + step.bank.wide;
	const gap = 2 * (bankRun + 0.12) + 0.018;
	for (const x of [-6, -3, 0, 3, 6]) {
		const below = low!.at[1] + fieldZ(low!, x, -1.5);
		const above = high!.at[1] + fieldZ(high!, x, 1.5);
		expect(below - above).toBeCloseTo(gap, 6);
	}
	expect(channels[0]!.outlet[1]).toBeCloseTo(low!.bed + 0.008);
});

test("an ungated outlet spills only above its sill, independent of the gate schedule", () => {
	const steps = [
		{ wide: 4, deep: 3, rise: 0.3 },
		{ wide: 4, deep: 3, rise: 0.22 },
	];
	const plan = terracePlan({ steps, channels: [{ upper: 1, sill: 0.07 }] });
	expect(plan.channels[0]!.gated).toBe(false);
	const wet = terraceWater(plan, [0, 0.16]);
	const closedSchedule = wet.read(wet.initial, [0]).flows[0]!;
	expect(closedSchedule.rate).toBeGreaterThan(0);
	expect(wet.read(wet.initial, [1]).flows[0]).toEqual(closedSchedule);
	const dry = terraceWater(plan, [0, 0.05]);
	expect(dry.read(dry.initial, [1]).flows[0]!.rate).toBe(0);
	const volumes = [...wet.initial];
	for (let i = 0; i < 900; i++) wet.step(volumes, 2, [0]);
	expect(volumes[0]! + volumes[1]!).toBeCloseTo(wet.initial[1]!, 12);
	expect(wet.read(volumes, []).depths[1]).toBeCloseTo(0.07, 3);
	expect(
		terracePlan({ steps, channels: [{ upper: 1, gate: true }] }).channels[0]!
			.gated,
	).toBe(true);
});

test("a farmhouse exposes the door location and scales the roof and facade", () => {
	const compact = farmhouse(
		{ wide: 6, deep: 4, bays: 3, entry: 0, wall: "earth", windows: [1] },
		40,
	);
	const broad = farmhouse(
		{ wide: 8, deep: 6, bays: 4, entry: 3, wall: "brick", eaves: 0.82 },
		40,
	);
	expect(compact.doorX).toBeCloseTo(-2);
	expect(broad.doorX).toBeCloseTo(3);
	expect(broad.high).toBeGreaterThan(compact.high);
	expect(broad.shape.position.every(Number.isFinite)).toBe(true);
	expect(() =>
		farmhouse({ wide: 6, deep: 4, entry: 1, windows: [1] }, 40),
	).toThrow("doorway");
});
