import { test, expect } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { comicTrack, motionTrail, projected, type Cue } from "../film/comic";
import {
	comic,
	type Rays,
	type Region,
	type Point,
} from "../src/algorithms/comic";
import { cut, face, rectangle } from "../src/algorithms/comic-clip";
import { check, stroke } from "../src/algorithms/comic-rays";
import { aloneOf } from "./alone";

const page = { wide: 1.6, high: 0.9 };
const center: Point = [0, 0];
const one: Rays = {
	id: "spot",
	kind: "rays",
	at: center,
	hole: [0.2, 0.12],
	edge: true,
	groups: 1,
	perGroup: 1,
	jitter: 0,
	vary: 0,
};
const tap: Cue = {
	id: "tap",
	target: "pin",
	recipe: "impact",
	from: 120,
	until: 126,
	enter: 2,
	leave: 2,
	size: 0.09,
};
const pin = { pin: { at: center } };
const track = (cue: Cue) => comicTrack({ version: 1, seed: 73, cues: [cue] });
const set = (values: Partial<Rays>, reserved: Region[] = []) =>
	comic({ page, items: [{ ...one, ...values } as Rays], reserved }, 73);

test("rays work with no DOM, with stable id-local spacing, lengths and density", async () => {
	const { comic: bare } = await aloneOf<
		typeof import("../src/algorithms/comic")
	>("algorithms/comic.ts");
	const focus = { ...one, groups: 24, perGroup: 3 };
	const picture = bare({ page, items: [focus] }, 73);
	expect(picture.paths).toHaveLength(72);
	expect(
		picture.paths
			.slice(0, 4)
			.map((p) => Math.round((p.theta * 1800) / Math.PI) / 10),
	).toEqual([-175.5, -172.5, -169.5, -160.5]);
	const varied = {
		...focus,
		jitter: 1,
		vary: 0.88,
		rough: 0.25,
		spacing: "arc" as const,
		holeAngle: 0.42,
	};
	const all = comic({ page, items: [varied] }, 73);
	expect(all.paths).toEqual(bare({ page, items: [varied] }, 73).paths);
	const half = comic(
		{
			page,
			items: [
				{ ...one, id: "other" },
				{ ...varied, density: 0.5 },
			],
		},
		73,
	);
	expect(half.paths.slice(1)).toHaveLength(36);
	for (const p of half.paths.slice(1)) expect(p).toEqual(all.paths[p.k]!);
	expect(comic({ page, items: [varied] }, 74).paths).not.toEqual(all.paths);
});

test("inner and outer limits, zero length, rotated hole, offscreen and invalid input", () => {
	expect(set({}).paths[0]!.points[0]!.at[0]).toBeCloseTo(0.41, 10);
	expect(set({ aim: Math.PI / 2 }).paths[0]!.points[0]!.at[1]).toBeCloseTo(
		0.2355,
		10,
	);
	expect(set({ holeAngle: Math.PI / 2 }).paths[0]!.length).toBeCloseTo(
		(0.8 - 0.12) * 0.65,
		10,
	);
	for (const values of [
		{ density: 0 },
		{ grow: 0 },
		{ reach: 0 },
		{ opacity: 0 },
	])
		expect(set(values).fills).toHaveLength(0);
	expect(set({ at: [0.79, 0], hole: [0.02, 0.02] }).issues[0]!.code).toBe(
		"noRoom",
	);
	expect(set({ at: [0.81, 0] }).issues[0]!.code).toBe("outside");
	for (const values of [
		{ edge: false, size: 0.01 },
		{ width: NaN },
		{ groups: 0 },
		{ hole: [0, 0.1] },
		{ density: 1.01 },
		{ shortRatio: -1 },
		{ groups: 256, perGroup: 3 },
		{ bad: 1 },
	])
		expect(() => set(values as Partial<Rays>)).toThrow(RangeError);
	expect(() => comic({ page, items: [one, one] }, 1)).toThrow("duplicate");
	expect(() => comic({ page, items: [one] }, 0.1)).toThrow(RangeError);
	const full = { ...one, groups: 128, perGroup: 4 };
	expect(
		comic({ page, items: [full, { ...full, id: "b" }] }, 1).paths,
	).toHaveLength(1024);
	expect(
		comic({ page, items: [full, { ...full, id: "b" }, { ...one, id: "c" }] }, 1)
			.issues[0]?.code,
	).toBe("budgetExceeded");
});

test("round or fade fractional counts, outline width and geometric deviation", () => {
	const three = { groups: 3, density: 0.5 };
	expect(set(three).paths.map((p) => p.opacity)).toEqual([1, 1]);
	expect(
		set({ ...three, densityMode: "fade" })
			.paths.map((p) => p.opacity)
			.sort(),
	).toEqual([0.5, 1]);
	const shaped = set({ rough: 0.5, waves: 1, taper: [1, 1], rim: 0.001 });
	expect(shaped.paths[0]!.points.length).toBe(17);
	expect(shaped.fills.map((p) => p.paint)).toEqual(["rim", "ink"]);
	const p = set({ taper: [0, 0], power: 1.5 }).paths[0]!.points;
	expect(p[0]!.width).toBe(0);
	expect(p.at(-1)!.width).toBe(0);
	expect(Math.max(...p.map((s) => s.width))).toBe(0.003);
});

test("both edges stay within the error bound even for a displaced line", () => {
	const values = check(
		{ ...one, rough: 0.5, waves: 1, taper: [1, 1] },
		page.high,
	);
	const sample = stroke(values, [0, 0], [1, 0], () => 1, page.high / 8640)!;
	expect(sample.points).toHaveLength(17);
	expect(sample.points[8]!.at[1] * 1200).toBeCloseTo(1.8, 10);
	let error = 0;
	for (let i = 1; i < sample.points.length; i++) {
		const a = sample.points[i - 1]!,
			b = sample.points[i]!;
		expect(b.u).toBeGreaterThan(a.u);
		for (let j = 1; j < 64; j++) {
			const u = a.u + ((b.u - a.u) * j) / 64;
			const chord = a.at[1] + ((b.at[1] - a.at[1]) * j) / 64;
			error = Math.max(error, Math.abs(chord - 0.0015 * Math.sin(Math.PI * u)));
		}
	}
	expect(error * 1200).toBeLessThan(0.125);
	expect(stroke(values, center, center, () => 1, 0.0001)).toBeUndefined();
	expect(set({ grow: Number.MIN_VALUE }).fills).toEqual([]);
});

test("overlapping protection, invalid polygons and mask limits", () => {
	const mask: Region = {
		kind: "rect",
		at: [0.55, 0],
		wide: 0.1,
		high: 0.13,
		id: "first",
	};
	const out = set({ taper: [1, 1] }, [
		mask,
		{ ...mask, at: [0.6, 0], id: "second" },
	]);
	expect(out.visible).toBe(1);
	expect(out.fills).toHaveLength(2);
	expect(out.fills[0]!.outer.every(([x]) => x < 0.5)).toBeTrue();
	expect(out.fills[1]!.outer.every(([x]) => x > 0.65)).toBeTrue();
	expect(() =>
		set({}, [
			{
				kind: "polygon",
				id: "invalid",
				points: [
					[0, 0],
					[1, 1],
					[1, 0],
					[0, 1],
				],
			},
		]),
	).toThrow();
	const many = Array.from({ length: 32 }, (_, i) => ({
		...mask,
		id: String(i),
	}));
	expect(set({}, many).issues).toEqual([]);
	expect(set({}, [...many, mask]).issues).toEqual([
		{
			code: "budgetExceeded",
			id: "page",
			by: "reserved",
			limit: 32,
			actual: 33,
		},
	]);
});

test("a rotated hole clips even the thin end of a tapered ray", () => {
	// At k = 11, cutting off the tip leaves a segment just over 1e-10 m.
	const plan = comic(
		{
			page,
			items: [
				{
					...one,
					id: "r",
					hole: [0.12, 0.08],
					holeAngle: 0.6,
					groups: 24,
					perGroup: 3,
					jitter: 0.2,
					reach: 1,
					width: 0.012,
					rim: 0.003,
				},
			],
		},
		73,
	);
	expect(plan.issues).toEqual([]);
	expect(plan.visible).toBe(72);
	const points = plan.fills.flatMap((p) => p.outer);
	const c = Math.cos(0.6),
		s = Math.sin(0.6);
	expect(
		points.every(
			([x, y]) =>
				Number.isFinite(x + y) &&
				((x * c + y * s) / 0.12) ** 2 + ((y * c - x * s) / 0.08) ** 2 >=
					1 - 1e-12,
		),
	).toBeTrue();
});

test("a reserved area splits a face, leaves a hole or just touches an edge", () => {
	const band = face(rectangle(0, 0, 3, 1));
	const two = cut(band, rectangle(0, 0, 1, 2));
	expect(two.map((s) => s.outer[0])).toEqual([
		[-3, -1],
		[1, -1],
	]);
	expect(cut(band, rectangle(0, 0, 1, 0.5))[0]!.holes).toHaveLength(1);
	expect(cut(band, rectangle(0, 2, 1, 1))).toHaveLength(1);
	expect(cut(band, rectangle(0, 0, 3, 1))).toHaveLength(0);
	expect(cut(band, rectangle(0, 0, 3, 1), true)).toEqual([band]);
	const cutThrough = set({ taper: [1, 1] }, [
		{ kind: "rect", id: "subtitle", at: [0.6, 0], wide: 0.1, high: 0.15 },
	]);
	expect(cutThrough.visible).toBe(1);
	expect(cutThrough.fills).toHaveLength(2);
	const masked = set({ width: 0.04, taper: [1, 1] }, [
		{ kind: "ellipse", id: "number", at: [0.6, 0], radii: [0.011, 0.01] },
	]);
	expect(masked.fills[0]!.holes).toHaveLength(1);
	expect(
		set({ taper: [1, 1] }, [
			{
				kind: "polygon",
				id: "label",
				points: [
					[0.5, -0.1],
					[0.65, -0.1],
					[0.6, 0.1],
				],
			},
		]).fills,
	).toHaveLength(2);
});

test("notice follows the temple and never leaves just part of the mark", () => {
	const notice = comicTrack({
		version: 1,
		seed: 73,
		cues: [
			{
				id: "see",
				recipe: "notice",
				target: "temple",
				from: 144,
				until: 152,
				size: 0.06,
			},
		],
		style: { widthScale: 1.25, rim: 0.0005 },
	});
	const target = { temple: { at: [-0.45, 0.1], face: [-0.55, 0.1] } } as const;
	const sample = notice.at(147, target);
	expect(sample.visible).toBe(3);
	expect(sample.items[0]!.width).toBeCloseTo(0.00375);
	for (const [i, p] of sample.paths.entries())
		expect(p.theta).toBeCloseTo((i - 1) * 0.35, 10);
	expect(notice.at(147, { temple: { at: center } }).issues[0]!.code).toBe(
		"missingDirection",
	);
	expect(notice.at(147, { temple: null }).issues[0]!.code).toBe("hidden");
	expect(
		notice.at(147, target, [
			{ kind: "rect", id: "words", at: [-0.409, 0.1], wide: 0.01, high: 0.01 },
		]).fills,
	).toEqual([]);
	expect(notice.at(147, target)).toEqual(sample);
});

test("tap uses every other candidate and an exclusive end even on seek", () => {
	const shot = track(tap);
	const opacity = (f: number) => shot.at(f, pin).paths[0]?.opacity ?? 0;
	const times = [119, 120, 121, 122, 123, 124, 125, 126];
	expect(times.map(opacity)).toEqual([0, 0.5, 1, 1, 1, 1, 0.5, 0]);
	const before = shot.at(121, pin);
	expect(before.visible).toBe(7);
	for (const p of before.paths)
		expect(p.length).toBeCloseTo(p.k % 2 ? 0.043875 : 0.0675, 10);
	times.toReversed().map(opacity);
	expect(shot.at(121, pin)).toEqual(before);
	const moving = track({
		...tap,
		enter: 0,
		leave: 0,
		tracks: {
			reach: [
				[0, 0.2],
				[1, 0.9],
			],
		},
	});
	expect(moving.at(122, pin).items[0]!.reach).toBeCloseTo(0.48);
	expect(() => track({ ...tap, until: 120 })).toThrow();
	expect(() =>
		track({
			...tap,
			set: { grow: 0.3 },
			tracks: {
				grow: [
					[0, 0.5],
					[1, 1],
				],
			},
		}),
	).toThrow();
	expect(() => shot.at(121, {})).toThrow("target");
	expect(() => track({ ...tap, edge: true } as Cue)).toThrow("tap.edge");
	const thick = track({
		...tap,
		set: { rim: 0.003 },
		tracks: {
			width: [
				[0, 0.008],
				[1, 0.012],
			],
		},
	});
	expect(thick.at(125, pin).items[0]!.width).toBeCloseTo(0.012);
});

test("projection rejects points behind the camera and outside the current view", () => {
	const camera = new PerspectiveCamera(90, 1, 0.1, 10);
	camera.updateMatrixWorld();
	expect(projected(camera, new Vector3(0, 0, -1))).toEqual([0, 0]);
	for (const point of [
		[0, 0, 1],
		[0, 0, -0.01],
		[0, 0, -11],
		[4, 0, -1],
	])
		expect(projected(camera, new Vector3(...point))).toBeNull();
});

test("parallel lines share seeded lanes, keep their direction and leave a protected band", async () => {
	const { comic: bare } = await aloneOf<
		typeof import("../src/algorithms/comic")
	>("algorithms/comic.ts");
	const item = {
		id: "speed",
		kind: "parallel",
		at: [0.3, 0] as Point,
		size: 0.4,
		band: 0.2,
		groups: 8,
		perGroup: 2,
		reach: 1,
		jitter: 0.8,
	} as const;
	const plan = bare({ page, items: [item] }, 73);
	expect(plan.paths).toHaveLength(16);
	for (const p of plan.paths) {
		expect(p.points.every((q) => q.at[1] === p.points[0]!.at[1])).toBeTrue();
		expect(p.points.at(-1)!.at[0]).toBeCloseTo(0.3, 12);
	}
	const half = comic({ page, items: [one, { ...item, density: 0.5 }] }, 73);
	expect(half.paths.slice(1)).toHaveLength(8);
	for (const p of half.paths.slice(1)) expect(p).toEqual(plan.paths[p.k]!);
	const masked = comic(
		{
			page,
			items: [item],
			reserved: [
				{ id: "caption", kind: "rect", at: [0.1, 0], wide: 0.09, high: 0.24 },
			],
		},
		73,
	);
	expect(masked.visible).toBe(16);
	expect(
		masked.fills.every(
			({ outer }) =>
				outer.every(([x]) => x < 0.055) || outer.every(([x]) => x > 0.145),
		),
	).toBeTrue();
});

test("a trajectory draws behind the target, trims by arc length and splits a reversal", () => {
	const trail = {
		id: "ball",
		kind: "trail" as const,
		at: [0.3, 0.1] as Point,
		points: [
			[-0.3, -0.1],
			[0.1, -0.1],
			[0.3, 0.1],
		] as const,
		clearance: 0.05,
		band: 0,
		groups: 1,
		perGroup: 1,
		reach: 1,
		vary: 0,
	};
	const plan = comic({ page, items: [trail] }, 73);
	expect(plan.issues).toEqual([]);
	expect(plan.paths[0]!.length).toBeCloseTo(
		0.4 + Math.hypot(0.2, 0.2) - 0.05,
		10,
	);
	expect(plan.paths[0]!.points.at(-1)!.at[0]).toBeCloseTo(
		0.3 - 0.05 / Math.SQRT2,
		10,
	);
	const back = comic(
		{
			page,
			items: [
				{
					...trail,
					clearance: 0,
					points: [
						[0, 0],
						[0.2, 0],
						[0, 0],
					],
				},
			],
		},
		73,
	);
	expect(back.paths).toHaveLength(2);
	expect(back.visible).toBe(1);
	expect(back.issues).toEqual([]);
	expect(
		comic(
			{
				page,
				items: [
					{
						...trail,
						points: [
							[0, 0],
							[0, 0],
						],
					},
				],
			},
			73,
		).fills,
	).toEqual([]);
});

test("history uses the current camera and stops on a hidden sample, cut, jump or stationary frame", () => {
	const camera = new PerspectiveCamera(90, 1, 0.1, 10);
	camera.updateMatrixWorld();
	const points = [0, 0.1, 0.3, 0.3, 0.3, 0.3, 0.5, 0.55];
	const read = (frame: number) =>
		points[frame] === undefined
			? null
			: {
					at: new Vector3(points[frame], 0, -1),
					cut: "A",
				};
	const base = motionTrail(camera, 2, read)!;
	expect(base.points.map(([x]) => x)).toEqual([
		0, 0.08000000000000003, 0.24000000000000005,
	]);
	expect(motionTrail(camera, 3, read)).toBeNull();
	expect(
		[3, 4, 5, 6].map(
			(frame) => motionTrail(camera, frame, read, { linger: 3 })?.opacity,
		),
	).toEqual([1, 1 - 1 / 3, 1 - 2 / 3, 1]);
	expect(motionTrail(camera, 6, read)?.points).toHaveLength(2);
	expect(
		motionTrail(camera, 2, (frame) => ({
			...read(frame)!,
			cut: frame === 2 ? "B" : "A",
		})),
	).toBeNull();
	expect(
		motionTrail(camera, 2, (frame) => ({
			...read(frame)!,
			hidden: frame === 1,
		})),
	).toBeNull();
	expect(
		motionTrail(
			camera,
			4,
			(frame) => ({ ...read(frame)!, hidden: frame === 3 }),
			{ linger: 3 },
		),
	).toBeNull();
	expect(
		motionTrail(camera, 2, (frame) => ({ ...read(frame)!, jump: frame === 2 })),
	).toBeNull();
	expect(
		motionTrail(camera, 2, (frame) => ({
			...read(frame)!,
			at: new Vector3(0, 0, frame === 0 ? 1 : -1),
		})),
	).toBeNull();
	const broken = motionTrail(camera, 2, (frame) =>
		frame === 0 ? { at: new Vector3(0, 0, 1), cut: "A" } : read(frame),
	);
	expect(broken?.points).toHaveLength(2);
	camera.position.x = 0.1;
	camera.updateMatrixWorld();
	expect(motionTrail(camera, 2, read)?.points).not.toEqual(base.points);
	expect(
		motionTrail(camera, 2, () => ({ at: new Vector3(0, 0, -1), cut: "A" })),
	).toBeNull();
});

test("all marks keep whole silhouettes and shiver draws arcs outside the object", () => {
	const names = [
		"sweat",
		"tear",
		"anger",
		"star",
		"gloom",
		"dizzy",
		"question",
		"exclaim",
	] as const;
	const counts = [1, 1, 4, 1, 6, 1, 2, 2];
	for (const [i, recipe] of names.entries()) {
		const mark = track({
			id: recipe,
			recipe,
			target: "pin",
			from: 0,
			until: 2,
			size: 0.16,
		});
		const picture = mark.at(0, pin);
		expect(picture.issues).toEqual([]);
		expect(picture.visible).toBe(counts[i]!);
		expect(
			mark.at(0, pin, [
				{ id: "face", kind: "rect", at: center, wide: 0.1, high: 0.25 },
			]).fills,
		).toEqual([]);
	}
	const stars = track({
		id: "d",
		recipe: "dizzy",
		target: "pin",
		from: 0,
		until: 2,
		size: 0.16,
		shape: { stars: 5 },
	});
	expect(stars.at(0, pin).visible).toBe(5);
	const shiver = track({
		id: "s",
		recipe: "shiver",
		target: "pin",
		from: 0,
		until: 2,
		radii: [0.15, 0.12],
	});
	const p = shiver.at(0, pin, [
		{ id: "face", kind: "ellipse", at: center, radii: [0.12, 0.095] },
	]);
	expect(p.issues).toEqual([]);
	expect(p.visible).toBe(3);
	expect(
		p.paths.every((path) =>
			path.points.every(
				(point) => Math.hypot(point.at[0] / 0.15, point.at[1] / 0.12) > 0.96,
			),
		),
	).toBeTrue();
	const motion = track({
		id: "shake",
		recipe: "shiver",
		target: "pin",
		from: 0,
		until: 9,
		radii: [0.15, 0.12],
		shake: { amplitude: 0.02, hz: 3 },
	});
	const shaken = motion.at(2, pin);
	const item = shaken.items[0];
	expect(item?.at).toEqual(center);
	if (item?.kind !== "shiver") throw new Error("missing shiver");
	expect(item.radii[0]).toBeCloseTo(0.17, 12);
	expect(item.radii[1]).toBeCloseTo(0.14, 12);
	motion.at(7, pin);
	expect(motion.at(2, pin)).toEqual(shaken);
	expect(() =>
		track({
			id: "d",
			recipe: "star",
			target: "pin",
			from: 0,
			until: 2,
			size: 0.16,
			shape: { tips: 13 },
		}),
	).toThrow("d.shape.tips");
});

test("placement keeps one side over time, chooses the smaller peak overlap, and reports impossible or unknown frames", () => {
	const cue = {
		id: "a",
		recipe: "star",
		target: "pin",
		from: 0,
		until: 3,
		size: 0.12,
	} as const;
	const candidate = track({ ...cue, sides: ["top", "right"] });
	expect(candidate.at(0, pin).issues[0]?.code).toBe("unprepared");
	const prepare = candidate.prepare((frame) => ({
		targets: pin,
		reserved:
			frame === 2
				? [{ id: "face", kind: "rect", at: [0, 0.13], wide: 0.1, high: 0.18 }]
				: [],
	}));
	expect(prepare.placements?.get("a")).toMatchObject({
		position: { side: "right", far: false },
	});
	expect(prepare.placements?.get("a")?.rejected).toMatchObject([
		{ by: "face", frame: 2 },
		{ by: "face", frame: 2 },
	]);
	const first = prepare.at(0, pin);
	prepare.at(2, pin);
	expect(prepare.at(0, pin)).toEqual(first);
	const impossible = candidate.prepare(() => undefined);
	expect(impossible.at(0, pin).issues[0]?.code).toBe("noPlacement");
	expect(impossible.placements?.get("a")?.rejected[0]).toMatchObject({
		code: "unprepared",
		frame: 0,
	});

	const fixed = { ...cue, id: "b", target: "near", offset: [0, 0] as Point };
	const dynamic = (frame: number) => ({
		targets: {
			...pin,
			near: { at: [0, frame === 1 ? 0.16 : 0.22] as Point },
		},
	});
	const composite = comicTrack({
		version: 1,
		seed: 73,
		cues: [fixed, cue],
	}).prepare(dynamic);
	expect(composite.placements?.get("a")?.position?.side).not.toBe("top");
	for (let f = 0; f < 3; f++)
		expect(composite.at(f, dynamic(f).targets).issues).toEqual([]);
	const peak = comicTrack({
		version: 1,
		seed: 73,
		cues: [
			{ ...cue, sides: ["top"], overlap: "decoration" },
			{ ...fixed, overlap: "decoration" },
		],
	}).prepare((frame) => ({
		targets: { ...pin, near: { at: [0, frame === 1 ? 0.035 : 0.19] } },
	}));
	expect(peak.placements?.get("a")?.position).toEqual({
		side: "top",
		far: true,
	});
	const allowed = comicTrack({
		version: 1,
		seed: 73,
		cues: [
			{ ...fixed, id: "a", target: "pin", overlap: "decoration" },
			{ ...fixed, overlap: "decoration" },
		],
	}).prepare(dynamic);
	expect(allowed.at(0, { ...pin, near: { at: center } }).visible).toBe(2);
});
