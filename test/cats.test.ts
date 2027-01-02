import { expect, test } from "bun:test";
import {
	inspectGeometry,
	makeAnimal,
	type MadeAnimal,
} from "../src/animals/animal";
import { settled } from "../src/animals/asked";
import { catComb } from "../src/animals/cat-surface";
import {
	catGesture,
	catGestures,
	type CatGesture,
} from "../src/animals/cat-motion";
import {
	catBreeds,
	catRanges,
	catMarkings,
	type CatOptions,
	type CatMarking,
} from "../src/animals/cats";
import { eyelids, surfaceOf } from "../src/animals/face";
import { readAnimalBank } from "../src/animals/model";
import { blendMotionFrames, buildMotion } from "../src/animals/motion";
import { getAnatMap, paintAnimalTexture } from "../src/animals/paint";
import { BONE_INDEX as B, rotateBoneChain } from "../src/animals/rig";
import { legs, walkDuty } from "../src/animals/support";
import { understood } from "../src/animals/understood";

const file = "src/animals/assets/animals.bin";
const sample = { species: "cat", seed: 27, sex: -0.5 };
const american = { ...sample, cat: { breed: "americanShorthair" as const } };

test("only an explicit breed enables the new cat shapes, with bounded individual overrides", () => {
	expect(settled(sample).cat).toBeUndefined();
	expect(settled({ ...american, species: "shiba" }).cat).toBeUndefined();
	expect(
		understood({ ...sample, cat: { breed: "constructor" } }).cat,
	).toBeUndefined();
	const input = understood({
		...sample,
		cat: {
			breed: "ragdoll",
			marking: "unknown",
			nose: 12,
			pads: -8,
			blaze: 0,
			socks: -1,
			eyeDepth: NaN,
		},
	});
	expect(input.cat).toEqual({
		breed: "ragdoll",
		nose: 1,
		pads: -1,
		blaze: 0,
		socks: 0,
	});
	expect(settled(input).cat).toMatchObject({
		marking: "point",
		blaze: 0,
		socks: 0,
		eyeDepth: 0,
	});
	const kitten = {
		...input,
		age: 0.4,
		dials: { eye_size: 0.32 },
		look: { eyeColour: "#919873" },
	};
	expect(settled(understood(JSON.parse(JSON.stringify(kitten))))).toEqual(
		settled(kitten),
	);
});

function noseDepth(a: MadeAnimal) {
	let tip = -Infinity,
		eye = -Infinity;
	const nose = a.pieces.find((p) => p.name === "nose")!.at;
	for (let i = 2; i < nose.length; i += 3) tip = Math.max(tip, nose[i]!);
	for (const i of a.eye) eye = Math.max(eye, a.at[3 * i + 2]!);
	return tip - eye;
}

test("a portrait drops non-feline parts and limits shared dials on input and reload", () => {
	const inconsistent = {
		...american,
		mixWith: "wolf",
		mixAmount: 1,
		shoulderHeight: 1.3,
		ears: { kind: "lopLong" as const },
		horns: { kind: "goat" as const, amount: 1 },
		coat: { beard: 1, wool: 1, mane: 1, ruff: 0.25 },
		look: { pupil: "horizontal" as const },
		tail: { kind: "curled" as const },
		dials: { muzzle_len: 1.1, stop_angle: 1, eye_apart: -0.7, eye_size: 1.1 },
	};
	const saved = understood(inconsistent);
	expect(saved.dials).toEqual({ eye_apart: -0.2, eye_size: 0.3 });
	expect(saved.horns).toBeUndefined();
	expect(saved.mixWith).toBeUndefined();
	const fitted = settled(inconsistent);
	expect(fitted).toEqual(settled(saved));
	expect(fitted).toMatchObject({
		shoulderHeight: 0.38,
		mixAmount: 0,
		cat: american.cat,
		horns: { kind: "none", amount: 0 },
		ears: { kind: "pointed" },
		look: { pupil: "vertical" },
		tail: { kind: "straight" },
		coat: { beard: 0, wool: 0, mane: 0, ruff: 0.25 },
	});
});

test("cat profiles keep each cornea seated and the chin behind the nose at opposing limits", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	for (const breed of Object.keys(catBreeds) as CatOptions["breed"][]) {
		for (const nose of [-1, 1])
			for (const chin of [-1, 1])
				for (const aperture of [-1, 1]) {
					const dials = Object.fromEntries(
						Object.entries(catRanges).map(([key, range]) => {
							const sign =
								key === "eye_apart" || key === "skull_wide" ? chin : aperture;
							return [key, range[sign > 0 ? 1 : 0]];
						}),
					);
					const a = makeAnimal(bank, {
						...sample,
						dials,
						age: aperture !== nose && chin !== nose ? 0.4 : 1,
						cat: {
							breed,
							nose,
							chin,
							eyeDepth: chin,
							eyeTilt: chin,
							aperture,
							earSet: nose,
							bridge: aperture,
							forehead: nose,
							cheeks: chin,
							pads: nose,
							noseWidth: aperture,
							eyeBalance: chin,
						},
					});
					const { at, anat, rest, shoulderHeight: h } = a;
					const ray = surfaceOf(a);
					const origin = rest.tail[3 * B.head + 2]! - 0.32 * h;
					const label = [breed, nose, chin, aperture].join(" ");
					expect(noseDepth(a) / h, label).toBeGreaterThan(0.05);
					expect(noseDepth(a) / h, label).toBeLessThan(0.16);
					let tip = -Infinity,
						profile = -Infinity,
						smallest = Infinity,
						largest = 0;
					const leather = a.pieces.find((p) => p.name === "nose")!.at;
					for (let i = 2; i < leather.length; i += 3)
						tip = Math.max(tip, leather[i]!);
					for (let i = 0; i < at.length / 3; i++)
						if (anat[5 * i + 3] === 1)
							profile = Math.max(profile, at[3 * i + 2]!);
					expect(tip, label).toBeGreaterThan(profile);
					for (const i of new Set(a.eye)) {
						const j = 3 * i;
						const distance =
							(at[j + 2]! - ray(origin, at[j + 1]!, 0, at[j]!)[2]) / h;
						smallest = Math.min(smallest, distance);
						if (anat[5 * i + 2]! > 0.99) largest = Math.max(largest, distance);
					}
					expect(smallest, label).toBeGreaterThan(0);
					expect(largest, label).toBeLessThan(0.003);
				}
	}
});

test("the default and American Shorthair have a shallow stop, full lower cheeks and two rounded whisker pads", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	for (const breed of ["domestic", "americanShorthair"] as const) {
		const a = makeAnimal(bank, { ...sample, cat: { breed } });
		const { rest, shoulderHeight: h } = a;
		const y = rest.tail[3 * B.head + 1]!;
		const z = rest.tail[3 * B.head + 2]!;
		const ray = surfaceOf(a);
		const front = (x: number, up: number) =>
			(ray(z - 0.32 * h, y + up * h, 0, x * h)[2] - z) / h;
		// Sample the skin itself. Moving just the nose leather or the eyes
		// cannot fix a collapsed section between the forehead and muzzle.
		const start = front(0, 0.03);
		const end = front(0, 0.19);
		expect(start - end, breed).toBeGreaterThan(0.09);
		for (let i = 1; i < 8; i++) {
			const chord = start + (end - start) * (i / 8);
			const dip = chord - front(0, 0.03 + 0.02 * i);
			expect(dip, breed).toBeLessThan(0.023);
		}
		for (const side of [-1, 1]) {
			const width = (up: number) =>
				(side *
					ray(
						rest.head[3 * B.eye_l + 2]!,
						y + up * h,
						(side * Math.PI) / 2,
					)[0]) /
				h;
			const cheek = width(0.05);
			expect(width(-0.09) / cheek, breed).toBeGreaterThan(0.66);
			expect(width(-0.09) / cheek, breed).toBeLessThan(0.8);
			const pad = front(side * 0.05, -0.019);
			expect(pad - front(0, -0.019), breed).toBeGreaterThan(0.002);
			expect(pad - front(side * 0.1, -0.019), breed).toBeGreaterThan(0.01);
		}
	}
});

test("the American Shorthair has real depth between the cornea and nose, and a separately adjustable chin", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	const old = makeAnimal(bank, sample);
	const portrait = (dials: Partial<CatOptions>) =>
		makeAnimal(bank, { ...american, cat: { ...american.cat, ...dials } });
	const baseline = portrait({});
	expect(noseDepth(old)).toBeCloseTo(0.0133, 4);
	expect(noseDepth(baseline)).toBeGreaterThan(noseDepth(old) + 0.007);
	expect(noseDepth(portrait({ nose: -1 }))).toBeLessThan(
		noseDepth(baseline) - 0.004,
	);
	expect(noseDepth(portrait({ nose: 1 }))).toBeGreaterThan(
		noseDepth(baseline) + 0.004,
	);
	expect(noseDepth(portrait({ eyeDepth: 1 }))).toBeLessThan(
		noseDepth(baseline),
	);
	function aperture(a: MadeAnimal) {
		const rim = Array.from(a.eye, (i) => a.at[3 * i + 1]!);
		return Math.max(...rim) - Math.min(...rim);
	}
	expect(aperture(portrait({ aperture: 1 }))).toBeGreaterThan(
		1.32 * aperture(portrait({ aperture: -1 })),
	);
	const chin = portrait({ chin: 1 });
	expect(chin.rest.tail[B.jaw * 3 + 2]!).toBeGreaterThan(
		baseline.rest.tail[B.jaw * 3 + 2]! + 0.004,
	);
	expect(noseDepth(chin)).toBeCloseTo(noseDepth(baseline), 5);
	expect(old.portrait).toBeUndefined();
});

test("cat presets keep sound meshes at both ends of the facial controls, weighted tufts and floor contact", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	const lengths = new Map<string, number>();
	for (const breed of Object.keys(catBreeds) as CatOptions["breed"][]) {
		for (const n of [-1, 0, 1]) {
			const cat: CatOptions =
				n === 0
					? { breed }
					: {
							breed,
							nose: n,
							bridge: n,
							chin: n,
							forehead: n,
							cheeks: n,
							pads: n,
							eyeTilt: n,
							aperture: n,
							eyeBalance: n,
							earSet: n,
							noseWidth: n,
							eyeDepth: n,
							tufts: Math.max(n, 0),
						};
			const a = makeAnimal(bank, { ...sample, cat });
			const info = inspectGeometry(a);
			expect(info.nanCount, breed).toBe(0);
			expect(info.degenerateTris, breed).toBe(0);
			expect(info.minY, breed).toBeCloseTo(0, 4);
			expect(a.violations).toEqual([]);
			expect(noseDepth(a), breed).toBeGreaterThan(0);
			for (const p of a.pieces) {
				expect(p.at.every(Number.isFinite), breed).toBe(true);
				for (let i = 0; i < p.hold.length; i += 4)
					expect(
						p.hold[i]! + p.hold[i + 1]! + p.hold[i + 2]! + p.hold[i + 3]!,
					).toBe(255);
			}
			if (n === 0)
				lengths.set(
					breed,
					Math.abs(
						a.rest.tail[3 * B.tail5 + 2]! - a.rest.head[3 * B.tail1 + 2]!,
					) / a.shoulderHeight,
				);
		}
		for (const pose of ["stand", "sit", "lie"] as const) {
			const a = makeAnimal(bank, { ...sample, cat: { breed }, pose });
			const fur = a.pieces.filter((p) => p.coatUV);
			expect(fur.length, breed).toBeGreaterThan(0);
			for (const locks of fur) {
				expect(locks.uv.length).toBe((locks.at.length / 3) * 2);
				expect(
					locks.at.every((x, i) => i % 3 !== 1 || x >= -1e-5),
					breed + " " + pose,
				).toBe(true);
			}
		}
	}
	expect(lengths.get("japaneseBobtail")!).toBeLessThan(
		lengths.get("americanShorthair")! * 0.5,
	);
});

test("short coats break the silhouette across the crown, both cheeks and the chin", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	for (const breed of ["domestic", "americanShorthair"] as const) {
		const a = makeAnimal(bank, { ...sample, cat: { breed } });
		const { rest, shoulderHeight: h } = a;
		const fur = a.pieces.find((p) => p.name === "guard_hairs")!;
		const extent = (at: Float32Array, j: number) => {
			const x = at[j]! / h,
				up = (at[j + 1]! - rest.tail[3 * B.head + 1]!) / h;
			const z = (at[j + 2]! - rest.tail[3 * B.head + 2]!) / h;
			if (z < -0.38 || z > -0.032) return;
			if (Math.abs(x) < 0.068 && up > 0.19) return ["crown", up] as const;
			if (z > -0.156 && up < -0.083 && Math.abs(x) < 0.094)
				return ["chin", -up] as const;
			if (up > -0.052 && up < 0.122)
				return [x < 0 ? "right" : "left", Math.abs(x)] as const;
		};
		const edge = { crown: 0, chin: 0, left: 0, right: 0 };
		const tips = { crown: 0, chin: 0, left: 0, right: 0 };
		for (let i = 0; i < a.at.length / 3; i++) {
			if (a.anat[i * 5 + 3] !== 1) continue;
			const e = extent(a.at, i * 3);
			if (e) edge[e[0]] = Math.max(edge[e[0]], e[1]);
		}
		// A single stray hair is not enough to soften a contour.
		for (let j = 6; j < fur.at.length; j += 9) {
			const e = extent(fur.at, j);
			if (e && e[1] > edge[e[0]] + 0.003) tips[e[0]]++;
		}
		for (const [part, count] of Object.entries(tips))
			expect(count, breed + " " + part).toBeGreaterThan(12);
	}
});

test("each cat keeps planted paws in place during a walk", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	for (const breed of Object.keys(catBreeds) as CatOptions["breed"][]) {
		const {
			rest,
			family,
			shoulderHeight: h,
		} = makeAnimal(bank, { ...sample, cat: { breed } });
		const walk = buildMotion("walk", rest, family, h);
		const planted = new Map<string, number>();
		for (let i = 0; i < 96; i++) {
			const step = i / 96,
				t = step * walk.seconds;
			const st = walk.at(t),
				fk = rotateBoneChain(rest, st.rotations);
			for (const { toe, phase } of legs) {
				if ((step + phase) % 1 > walkDuty) {
					planted.delete(toe);
					continue;
				}
				const forward = fk.positions[3 * B[toe] + 2]! + walk.speed * t;
				if (!planted.has(toe)) planted.set(toe, forward);
				expect(Math.abs(planted.get(toe)! - forward) / h, breed).toBeLessThan(
					0.005,
				);
			}
		}
	}
});

test("ear leads gaze and head, eyelids and whiskers are reproducible when seeking in reverse", async () => {
	const a = makeAnimal(readAnimalBank(await Bun.file(file).bytes()), american);
	const pose = { rotations: {}, rootOffsetY: 0 };
	const first = catGesture(pose, "listen", 0.09);
	expect(first.rotations[B.ear_l_1]![1]).toBeGreaterThan(0);
	expect(first.cat!.gazeX).toBe(0);
	expect(first.rotations[B.head]![1]).toBe(0);
	expect(catGesture(pose, "listen", 0.17).cat!.gazeX).toBeGreaterThan(0);
	expect(
		catGesture(pose, "listen", 0.68, 1, -1).rotations[B.head]![1],
	).toBeLessThan(0);
	const eyes = eyelids(a);
	const full = catGesture(pose, "blink", 1.2);
	expect(blendMotionFrames(pose, full, 0.5).cat!.left).toBeCloseTo(0.5);
	const show = (frame: typeof full) =>
		eyes.close(0, undefined, undefined, frame.cat);
	show(full);
	const closed = eyes.at.slice();
	// The skin around both lid rims follows the blink, including the cheeks.
	for (const sign of [-1, 1])
		expect(
			a.skin.some(
				(i) => a.at[3 * i]! * sign > 0 && closed[3 * i + 1] !== a.at[3 * i + 1],
			),
		).toBe(true);
	eyes.close(1, [1, -1], undefined, catGesture(pose, "sleepy", 0.33).cat);
	expect(eyes.at.every((v, i) => v === closed[i])).toBe(true);
	const hair = a.pieces.find((p) => p.name === "vibrissae")!.at;
	const mouth = a.pieces.find((p) => p.name === "mouth")!.at;
	const tongue = a.pieces.find((p) => p.name === "tongue")!.at;
	show(catGesture(pose, "stalk", 0.8));
	expect(eyes.detail(hair)[0]).toBe(hair[0]);
	expect(eyes.detail(hair).some((v, i) => v !== hair[i])).toBe(true);
	show(catGesture(pose, "meow", 0.74));
	expect(eyes.detail(mouth).some((v, i) => v !== mouth[i])).toBe(true);
	expect(eyes.detail(tongue)[2]!).toBeGreaterThan(tongue[2]! + 0.01);
	const fur = a.pieces.find((p) => p.name === "guard_hairs")!.at;
	const moved = eyes.detail(fur);
	const root = moved.findIndex((v, i) => i % 9 === 1 && v < fur[i]! - 0.002);
	expect(root).toBeGreaterThan(0);
	expect(moved[root + 6]! - moved[root]!).toBeCloseTo(
		fur[root + 6]! - fur[root]!,
		6,
	);
	eyes.close(0);
	expect(eyes.detail(fur)).toEqual(fur);
	const startled = catGesture(pose, "recoil", 0.87);
	show(startled);
	const dilated = eyes.uv.slice();
	show({ ...startled, cat: { ...startled.cat!, dilation: 0 } });
	expect(
		a.eye.some(
			(i) =>
				Math.abs(dilated[2 * i]! - 0.919) + 0.001 <
				Math.abs(eyes.uv[2 * i]! - 0.919),
		),
	).toBe(true);
	const half = catGesture(pose, "blink", 0.68);
	show(half);
	const sampled = eyes.uv.slice();
	show(full);
	show(half);
	expect(eyes.uv.every((v, i) => v === sampled[i])).toBe(true);
	show(catGesture(pose, "blink", 3));
	expect(eyes.at.every((v, i) => v === a.at[i])).toBe(true);
	expect(eyes.uv.every((v, i) => v === a.uv[i])).toBe(true);
	expect(eyes.detail(mouth).every((v, i) => v === mouth[i])).toBe(true);
	expect(eyes.detail(tongue)).toEqual(tongue);
});

test("the same unposed head anchors each marking independently of the displayed pose", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	const paint = (marking: CatMarking, pose: "stand" | "sit" = "stand") => {
		const a = makeAnimal(bank, {
			...american,
			cat: { ...american.cat, marking },
			pose,
		});
		const pixels = paintAnimalTexture(
			bank.families.carnivore,
			a.settled,
			1.4,
			256,
			a.portrait,
		);
		return Bun.hash(pixels);
	};
	const colours = (Object.keys(catMarkings) as CatMarking[]).map((m) =>
		paint(m),
	);
	expect(new Set(colours).size).toBe(colours.length);
	expect(paint("calico", "sit")).toBe(paint("calico"));
});

test("white markings on one paw stay on that paw at both texture resolutions", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	const a = makeAnimal(bank, american);
	const family = bank.families[a.family];
	const left = settled({
		...american,
		cat: { ...american.cat, frontLeft: 0.67 },
	});
	const coverage = [];
	for (const size of [512, 1024]) {
		const uv = getAnatMap(family, size);
		const base = paintAnimalTexture(family, a.settled, 1.4, size, a.portrait);
		const paw = paintAnimalTexture(family, left, 1.4, size, a.portrait);
		let changed = 0,
			leg = 0,
			other = 0;
		for (let i = 0; i < uv.mask.length; i++) {
			if (!uv.mask[i]) continue;
			const front = Math.round(uv.data[5 * i + 3]!) === 4;
			if (front) leg++;
			if (base[i * 4] === paw[i * 4]) continue;
			if (front) changed++;
			else other++;
		}
		expect(other).toBe(0);
		expect(changed).toBeGreaterThan(0);
		coverage.push(changed / leg);
	}
	expect(Math.abs(coverage[0]! - coverage[1]!)).toBeLessThan(0.03);
});

test("the fur stays in bind space and neither texture nor eye balance leaks to the other side", async () => {
	const bank = readAnimalBank(await Bun.file(file).bytes());
	const a = makeAnimal(bank, american),
		sitting = makeAnimal(bank, { ...american, pose: "sit" });
	const comb = catComb(a);
	expect(comb.every(Number.isFinite)).toBe(true);
	expect(comb).toEqual(catComb(sitting));
	expect(a.eye.every((i) => comb[3 * i + 2] === -1)).toBe(true);
	expect(a.skin.every((i) => comb[3 * i + 2]! > 0)).toBe(true);

	const adjusted = makeAnimal(bank, {
		...american,
		cat: { ...american.cat, eyeBalance: 0.91 },
	});
	const span = (side: number) => {
		const y = Array.from(adjusted.eye)
			.filter((i) => side * adjusted.at[3 * i]! > 0)
			.map((i) => adjusted.at[3 * i + 1]!);
		return Math.max(...y) - Math.min(...y);
	};
	expect(span(1)).toBeGreaterThan(1.16 * span(-1));
	const family = bank.families[a.family],
		map = getAnatMap(family, 512);
	const paint = (dials: Partial<CatOptions>) =>
		paintAnimalTexture(
			family,
			settled({ ...american, cat: { ...american.cat, ...dials } }),
			1.4,
			512,
			a.portrait,
		);
	const base = paint({});
	for (const sign of [1, -1]) {
		const edited = paint(
			sign > 0 ? { leftStripe: 0.77 } : { rightStripe: -0.77 },
		);
		let own = 0,
			other = 0;
		for (let i = 0; i < map.mask.length; i++) {
			if (!map.mask[i] || base[i * 4] === edited[i * 4]) continue;
			if (
				sign * map.data[5 * i + 4]! > 0 &&
				Math.round(map.data[5 * i + 3]!) === 1
			)
				own++;
			else other++;
		}
		expect(own).toBeGreaterThan(10);
		expect(other).toBe(0);
	}
});

test("each cat gesture has a distinct performance and returns to a neutral face at three seconds", () => {
	const pose = { rotations: {}, rootOffsetY: 0 };
	const seen = new Set<string>();
	for (const key of Object.keys(catGestures) as CatGesture[]) {
		const sample = catGesture(pose, key, 1.05);
		seen.add(JSON.stringify(sample));
		const end = catGesture(pose, key, 3);
		expect(Object.values(end.cat!).every((v) => Math.abs(v) < 1e-6)).toBe(true);
		expect(
			Object.values(end.rotations)
				.flat()
				.every((v) => Math.abs(v!) < 1e-6),
		).toBe(true);
		expect(catGesture(pose, key, 1.05)).toEqual(sample);
	}
	expect(seen.size).toBe(8);
	const a = catGesture(pose, "nuzzle", 0.56, 1, 1),
		b = catGesture(pose, "nuzzle", 0.56, 1, -1);
	expect(a.cat!.left).toBeCloseTo(b.cat!.right);
	expect(a.rotations[B.head]![2]).toBeCloseTo(-b.rotations[B.head]![2]!);
});
