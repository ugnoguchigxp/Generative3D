import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { inspectGeometry, makeAnimal } from "../src/animals/animal";
import { settled } from "../src/animals/asked";
import {
	ALL_DIAL_BOUNDS,
	COAT_PATTERNS,
	PUPIL_SHAPES,
} from "../src/animals/dials";
import { eyelids } from "../src/animals/face";
import { agreeHeadDials } from "../src/animals/head-rules";
import { readAnimalBank } from "../src/animals/model";
import { buildMoodMotion, moods } from "../src/animals/mood";
import {
	applyExpressiveOverlay,
	blendMotionFrames,
	buildAllMotions,
	buildLieMotion,
	buildMotion,
	buildStretchMotion,
	computeLookAngles,
} from "../src/animals/motion";
import { getAnatMap, paintAnimalTexture } from "../src/animals/paint";
import { ALL_SPECIES_NAMES, another, between } from "../src/animals/species";
import {
	applyAffineLBS,
	BONE_INDEX,
	rotateBoneChain,
} from "../src/animals/rig";
import { legs, walkDistance, walkDuty, walkPose } from "../src/animals/support";
import { smallMotion, smallMotions } from "../src/animals/small-motion";
import { understood } from "../src/animals/understood";

const BIN_PATH = "src/animals/assets/animals.bin";

test("head-rules enforces linear constraints continuously", () => {
	const agreed = agreeHeadDials({
		eye_size: 1.1,
		skull_wide: -0.7,
		eye_apart: 1.1,
		ear_wide: 1.2,
		jaw_wide: 1.2,
		muzzle_wide: -0.7,
		stop_angle: 1.2,
		muzzle_len: 1.2,
	});
	expect(agreed.violations).toEqual([]);
	expect(agreed.dials.eye_apart!).toBeLessThanOrEqual(
		agreed.dials.skull_wide! + 0.56,
	);
	expect(agreed.dials.ear_wide!).toBeLessThanOrEqual(
		agreed.dials.skull_wide! + 0.91,
	);
});

test("between and understood reject cross-family mixes", () => {
	expect(() => between("wolf", "deer", 0.5)).toThrow();
	expect(() =>
		settled({ species: "wolf", mixWith: "deer", mixAmount: 0.5 }),
	).toThrow();
	const ok = between("dachshund", "greyhound", 0.4);
	expect(ok.mixWith).toBe("greyhound");
	const clean = understood({
		species: "wolf",
		mixWith: "deer",
		mixAmount: 0.5,
		dials: { muzzle_len: 999, unknownDial: 1 },
	});
	expect(clean.mixWith).toBeUndefined();
	expect(clean.dials?.muzzle_len).toBeLessThanOrEqual(1.2);
	expect(clean.dials?.unknownDial).toBeUndefined();
});

test("all 23 species + 50 random individuals have valid geometry, weights, and motions", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	expect(ALL_SPECIES_NAMES.length).toBe(23);

	for (const sp of ALL_SPECIES_NAMES) {
		const s = settled({ species: sp, seed: 7, sex: 0.9 });
		const a = makeAnimal(bank, s, { includePieces: true, applyPose: false });
		const info = inspectGeometry(a);
		expect(info.nanCount).toBe(0);
		expect(info.degenerateTris).toBe(0);
		expect(info.minY).toBeCloseTo(0, 3);
		expect(info.leftEarMeanX).toBeGreaterThan(0);
		expect(info.rightEarMeanX).toBeLessThan(0);
		expect(a.violations).toEqual([]);

		// Verify Piece skin weights sum to 255
		for (const p of a.pieces) {
			const nV = p.at.length / 3;
			for (let v = 0; v < nV; v++) {
				const sum =
					p.hold[v * 4]! +
					p.hold[v * 4 + 1]! +
					p.hold[v * 4 + 2]! +
					p.hold[v * 4 + 3]!;
				expect(sum).toBe(255);
			}
		}

		// Verify all 6 motions return finite values and positive speed for locomotion
		const motions = buildAllMotions(a.rest, a.family, a.shoulderHeight);
		expect(motions.length).toBe(6);
		for (const m of motions) {
			if (m.name === "walk" || m.name === "trot" || m.name === "run") {
				expect(m.speed).toBeGreaterThan(0);
			} else {
				expect(m.speed).toBe(0);
			}
			const st = m.at(m.seconds * 0.37);
			expect(Number.isFinite(st.rootOffsetY)).toBe(true);
		}
	}

	// 50 random individuals across both families
	for (let i = 0; i < 50; i++) {
		const sp = ALL_SPECIES_NAMES[i % ALL_SPECIES_NAMES.length]!;
		const v = another(sp, 500 + i * 19);
		const a = makeAnimal(bank, v, { includePieces: false, applyPose: false });
		const info = inspectGeometry(a);
		expect(info.nanCount).toBe(0);
		expect(info.degenerateTris).toBe(0);
		expect(a.violations).toEqual([]);
	}
});

test("golden has its own skull and pendant ears, with feathering behind the legs and below the tail", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const asked = { species: "golden", seed: 12, sex: 0.6 };
	const dog = makeAnimal(bank, asked);
	const short = makeAnimal(bank, { ...asked, coat: { kind: "smooth" } });
	const other = makeAnimal(bank, { ...asked, species: "retriever" });
	expect(dog.settled.coat.kind).toBe("long");
	expect(dog.pieces.some((p) => p.name === "feathering")).toBe(true);
	expect(short.pieces.some((p) => p.name === "feathering")).toBe(false);
	expect(dog.rest.head[BONE_INDEX.eye_l * 3]!).toBeGreaterThan(
		other.rest.head[BONE_INDEX.eye_l * 3]!,
	);
	const h = dog.shoulderHeight;
	const reach = new Float32Array(9);
	let lowEar = Infinity;
	for (let v = 0; v < dog.at.length / 3; v++) {
		const part = dog.anat[5 * v + 3]!;
		if (part === 2) lowEar = Math.min(lowEar, dog.at[v * 3 + 1]!);
		const k = 3 * v + (part < 4 ? 1 : 2);
		reach[part] = Math.max(reach[part]!, (short.at[k]! - dog.at[k]!) / h);
	}
	expect(lowEar).toBeLessThan(
		dog.rest.head[BONE_INDEX.eye_l * 3 + 1]! - 0.07 * h,
	);
	expect(reach[1]).toBeGreaterThan(0.045);
	expect(reach[3]).toBeGreaterThan(0.14);
	for (const part of [4, 5, 6, 7]) expect(reach[part]).toBeGreaterThan(0.053);
	expect(reach[8]).toBe(0);
});

test("long coats keep the fringe above the floor and paws planted at rest", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["retriever", "golden", "cat"]) {
		for (const pose of ["sit", "lie"] as const) {
			const dog = makeAnimal(bank, {
				species,
				seed: 12,
				pose,
				coat: { kind: "long" },
			});
			const fringe = dog.pieces.find((p) => p.name === "feathering")!;
			expect(fringe.at.every(Number.isFinite)).toBe(true);
			for (let i = 1; i < fringe.at.length; i += 3)
				expect(fringe.at[i]!).toBeGreaterThanOrEqual(0);
			const paws = [Infinity, Infinity, Infinity, Infinity];
			for (let i = 0; i < dog.at.length / 3; i++) {
				const leg = dog.anat[5 * i + 3]! - 4;
				if (leg >= 0 && leg < 4 && dog.anat[i * 5 + 2]! > 0.84)
					paws[leg] = Math.min(paws[leg]!, dog.at[3 * i + 1]!);
			}
			expect(Math.max(...paws), species + " " + pose).toBeLessThan(
				0.005 * dog.shoulderHeight,
			);
		}
	}
});

test("ear length extends down from the hinge on both retrievers", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["golden", "retriever"]) {
		const tip = (length: number) => {
			const dog = makeAnimal(
				bank,
				{ species, seed: 12, dials: { ear_len: length } },
				{ includePieces: false },
			);
			let low = Infinity;
			for (let i = 0; i < dog.at.length / 3; i++)
				if (dog.anat[5 * i + 3] === 2) low = Math.min(low, dog.at[3 * i + 1]!);
			return [low, dog.rest.tail[BONE_INDEX.ear_l_3 * 3 + 1]!];
		};
		const short = tip(-0.6),
			normal = tip(0),
			long = tip(1.2);
		for (const i of [0, 1]) {
			expect(short[i]!).toBeGreaterThan(normal[i]!);
			expect(long[i]!).toBeLessThan(normal[i]!);
		}
	}
});

test("explicit zero mane/horns respected and mixed lion/deer honor sex scaling", () => {
	expect(
		settled({ species: "lion", sex: 1, coat: { mane: 0 } }).coat.mane,
	).toBe(0);
	expect(
		settled({ species: "deer", sex: 1, horns: { amount: 0 } }).horns.amount,
	).toBe(0);

	const femaleLionMix = settled({
		species: "cat",
		mixWith: "lion",
		mixAmount: 0.6,
		sex: -1,
	});
	const maleLionMix = settled({
		species: "cat",
		mixWith: "lion",
		mixAmount: 0.6,
		sex: 1,
	});
	expect(femaleLionMix.coat.mane).toBeLessThan(maleLionMix.coat.mane);

	const femaleDeerMix = settled({
		species: "goat",
		mixWith: "deer",
		mixAmount: 0.8,
		sex: -1,
	});
	const maleDeerMix = settled({
		species: "goat",
		mixWith: "deer",
		mixAmount: 0.8,
		sex: 1,
	});
	expect(femaleDeerMix.horns.amount).toBeLessThan(maleDeerMix.horns.amount);
});

test("sit and graze motions compute grounded rootOffsetY and ear/tail overrides move vertices", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	for (const sp of ["shiba", "deer"]) {
		const s = settled({ species: sp, seed: 3, sex: 0.5 });
		const a = makeAnimal(bank, s, { includePieces: false, applyPose: false });
		const sit = buildMotion("sit", a.rest, a.family, a.shoulderHeight);
		const graze = buildMotion("graze", a.rest, a.family, a.shoulderHeight);
		const sitY = sit.at(0.5).rootOffsetY;
		const grazeY = graze.at(0.5).rootOffsetY;
		expect(Number.isFinite(sitY)).toBe(true);
		expect(Number.isFinite(grazeY)).toBe(true);
		expect(Math.abs(sitY)).toBeGreaterThan(0.005);
	}

	const baseShiba = makeAnimal(
		bank,
		settled({
			species: "shiba",
			seed: 1,
			ears: { droop: 0 },
			tail: { curl: 0.9 },
		}),
		{ includePieces: false, applyPose: false },
	);
	const moddedShiba = makeAnimal(
		bank,
		settled({
			species: "shiba",
			seed: 1,
			ears: { droop: 1 },
			tail: { curl: 0 },
		}),
		{ includePieces: false, applyPose: false },
	);
	let maxDiff = 0;
	for (let i = 0; i < baseShiba.at.length; i++) {
		maxDiff = Math.max(
			maxDiff,
			Math.abs(baseShiba.at[i]! - moddedShiba.at[i]!),
		);
	}
	expect(maxDiff).toBeGreaterThan(0.02);
});

test("paintAnimalTexture produces valid RGBA and dilates UV gutters across all 9 patterns & 3 pupils", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	const fam = bank.families.carnivore;
	const size = 128;
	const map = getAnatMap(fam, size);

	// Verify there is at least one border gutter pixel adjacent to a UV island
	let borderIdx = -1;
	for (let y = 1; y < size - 1 && borderIdx < 0; y++) {
		for (let x = 1; x < size - 1; x++) {
			const idx = y * size + x;
			if (
				!map.mask[idx] &&
				(map.mask[idx - 1] ||
					map.mask[idx + 1] ||
					map.mask[idx - size] ||
					map.mask[idx + size])
			) {
				borderIdx = idx;
				break;
			}
		}
	}

	for (const pattern of COAT_PATTERNS) {
		const pupil =
			PUPIL_SHAPES[COAT_PATTERNS.indexOf(pattern) % PUPIL_SHAPES.length]!;
		const s = settled({
			species: "shiba",
			seed: 12,
			coat: { pattern, baseColour: "#5b554e", subColour: "#eae5dc" },
			look: { pupil },
		});
		const rgba = paintAnimalTexture(fam, s, 1.4, size);
		expect(rgba.length).toBe(size * size * 4);
		let minLum = 255;
		let maxLum = 0;
		for (let i = 0; i < size * size; i++) {
			expect(rgba[i * 4 + 3]).toBe(255);
			const lum =
				rgba[i * 4]! * 0.299 +
				rgba[i * 4 + 1]! * 0.587 +
				rgba[i * 4 + 2]! * 0.114;
			if (lum < minLum) minLum = lum;
			if (lum > maxLum) maxLum = lum;
		}
		expect(maxLum - minLum).toBeGreaterThan(20);
		if (borderIdx >= 0) {
			expect(rgba[borderIdx * 4 + 3]).toBe(255);
		}
	}
});

test("expressive quadruped motions (lie, stretch, blend, overlay, lookAngles) stay finite and grounded", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	const shiba = makeAnimal(bank, settled({ species: "shiba", seed: 1 }), {
		includePieces: false,
		applyPose: false,
	});
	const lie = buildLieMotion(shiba.rest, shiba.family, shiba.shoulderHeight);
	const stretch = buildStretchMotion(
		shiba.rest,
		shiba.family,
		shiba.shoulderHeight,
	);
	expect(lie.speed).toBe(0);
	expect(stretch.speed).toBe(0);

	const lieF = lie.at(1.2);
	const stretchStart = stretch.at(0);
	const stretchMid = stretch.at(stretch.seconds * 0.5);
	const stretchEnd = stretch.at(stretch.seconds);
	expect(Number.isFinite(lieF.rootOffsetY)).toBe(true);
	expect(Number.isFinite(stretchMid.rootOffsetY)).toBe(true);
	expect(Math.abs(stretchStart.rootOffsetY)).toBeLessThan(0.02);
	expect(Math.abs(stretchEnd.rootOffsetY)).toBeLessThan(0.02);

	const midBlend = blendMotionFrames(lieF, stretchMid, 0.5);
	expect(Number.isFinite(midBlend.rootOffsetY)).toBe(true);
	const atZero = blendMotionFrames(lieF, stretchMid, 0);
	expect(atZero.rootOffsetY).toBeCloseTo(lieF.rootOffsetY, 6);

	const overlaid = applyExpressiveOverlay(midBlend, {
		lookYaw: 0.5,
		lookPitch: -0.2,
		headTilt: 0.15,
		earMood: 0.8,
		tailWag: { second: 0.25, speed: 3.0, amp: 0.3, lift: 0.2 },
		bark: 0.8,
	});
	expect(Number.isFinite(overlaid.rootOffsetY)).toBe(true);
	expect(Object.keys(overlaid.rotations).length).toBeGreaterThan(5);

	// Look target directly left (+X) should give positive yaw (~+PI/2)
	const leftLook = computeLookAngles(
		[0, 0, 0],
		0,
		[0, 0.3, 0.2],
		[1, 0.3, 0.2],
	);
	expect(leftLook.yaw).toBeGreaterThan(1.0);
	// Look target higher (+Y) should give negative pitch (-rx looks UP)
	const upLook = computeLookAngles([0, 0, 0], 0, [0, 0.3, 0.2], [0, 1.3, 1.2]);
	expect(upLook.pitch).toBeLessThan(-0.3);
});

test("walk keeps all four paws on the floor throughout each stance, including the loop seam", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	for (const species of ALL_SPECIES_NAMES) {
		const a = makeAnimal(
			bank,
			{ species, seed: 5, sex: 0.85 },
			{ includePieces: false },
		);
		const walk = buildMotion("walk", a.rest, a.family, a.shoulderHeight);
		for (const [toe, offset] of [
			["front_toe_l", 0],
			["front_toe_r", 0.5],
			["hind_toe_l", 0.25],
			["hind_toe_r", 0.75],
		] as const) {
			const j = BONE_INDEX[toe] * 3;
			let startZ = 0;
			for (let f = 0; f <= 24; f++) {
				const time = (f / 32 - offset) * walk.seconds;
				const st = walk.at(time);
				const pos = rotateBoneChain(a.rest, st.rotations).positions;
				const z = pos[j + 2]! + time * walk.speed;
				if (!f) startZ = z;
				const height = pos[j + 1]! + st.rootOffsetY;
				if (f <= 20) {
					expect(Math.abs(z - startZ)).toBeLessThan(0.005 * a.shoulderHeight);
					expect(Math.abs(height)).toBeLessThan(0.005 * a.shoulderHeight);
				}
				if (f === 24) expect(height).toBeGreaterThan(0.05 * a.shoulderHeight);
			}
		}
	}
});

test("lying brings the chest and paws of both film animals to the boards", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	for (const asked of [
		{ species: "shiba", seed: 12, sex: 0.6 },
		{ species: "cat", seed: 27, sex: -0.5 },
	]) {
		const a = makeAnimal(bank, { ...asked, pose: "lie" });
		for (const id of [0, 4, 5, 6, 7]) {
			let y = Infinity;
			for (let i = 0; i < a.at.length / 3; i++)
				if (a.anat[i * 5 + 3] === id) y = Math.min(y, a.at[i * 3 + 1]!);
			expect(Math.abs(y)).toBeLessThan(0.005 * a.shoulderHeight);
		}
	}
});

test("eye separation, ear shape, coat length and tail brush each affect their own region", async () => {
	const bank = readAnimalBank(
		new Uint8Array(await Bun.file(BIN_PATH).arrayBuffer()),
	);
	const base = { species: "shiba", seed: 12 };
	const a = makeAnimal(bank, base);
	for (const [id, change] of [
		[8, { dials: { eye_apart: 0.5 } }],
		[2, { ears: { kind: "lopLong" } }],
		[0, { coat: { kind: "long" } }],
		[3, { tail: { bushiness: 0 } }],
	] as const) {
		const b = makeAnimal(bank, { ...base, ...change });
		let moved = 0;
		for (let i = 0; i < a.at.length / 3; i++) {
			if (a.anat[i * 5 + 3] !== id) continue;
			for (let k = 0; k < 3; k++)
				moved = Math.max(moved, Math.abs(a.at[3 * i + k]! - b.at[3 * i + k]!));
		}
		expect(moved).toBeGreaterThan(0.001);
	}
});

test("each family responds to all body and head dials, including lateral eye spacing", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["shiba", "deer"]) {
		const base = { species, seed: 7, sex: 0 };
		const opts = { includePieces: false };
		const a = makeAnimal(bank, base, opts);
		for (const [key, bound] of Object.entries(ALL_DIAL_BOUNDS)) {
			const b = makeAnimal(
				bank,
				{ ...base, dials: { [key]: bound.max } },
				opts,
			);
			let distance = 0;
			for (let i = 0; i < a.at.length; i++) {
				if (
					(key === "eye_apart" || key === "eye_size") &&
					a.anat[Math.floor(i / 3) * 5 + 3] !== 8
				)
					continue;
				distance = Math.max(distance, Math.abs(a.at[i]! - b.at[i]!));
			}
			expect(distance, species + " " + key).toBeGreaterThan(
				0.001 * a.shoulderHeight,
			);
			expect(inspectGeometry(b).degenerateTris).toBe(0);
		}
	}
});

test("the cat keeps a shorter profile at both ends of the full dial range", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const tip = (species: string, dials: Record<string, number>) => {
		const a = makeAnimal(bank, { species, dials, shoulderHeight: 1, sex: 0 });
		return (
			a.rest.tail[3 * BONE_INDEX.head + 2]! -
			a.rest.head[3 * BONE_INDEX.eye_l + 2]!
		);
	};
	const bounds = (end: "min" | "max") =>
		Object.fromEntries(
			Object.entries(ALL_DIAL_BOUNDS).map(([key, b]) => [key, b[end]]),
		);
	const min = tip("cat", bounds("min")),
		neutral = tip("cat", {}),
		max = tip("cat", bounds("max"));
	expect(min).toBeGreaterThan(0.8 * neutral);
	expect(min).toBeLessThan(neutral);
	expect(max).toBeGreaterThan(neutral);
	expect(max).toBeLessThan(1.25 * neutral);
	expect(tip("cat", { muzzle_len: 1.2 })).toBeLessThan(tip("shiba", {}));
});

test("sitting settles both the coat and the four feet onto the floor", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["shiba", "cat", "dachshund", "corgi"]) {
		const a = makeAnimal(bank, {
			species,
			pose: "sit",
			sex: species === "cat" ? -0.5 : 0.6,
		});
		for (const p of [0, 4, 5, 6, 7]) {
			let min = Infinity;
			for (let v = 0; v < a.at.length / 3; v++) {
				if (a.anat[5 * v + 3] !== p || (p === 0 && a.anat[5 * v]! >= 0.32))
					continue;
				min = Math.min(min, a.at[3 * v + 1]!);
			}
			expect(min / a.shoulderHeight, species + " part " + p).toBeLessThan(
				0.005,
			);
		}
	}
});

test("eyelid motion is local, reversible and independent of frame order", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["shiba", "cat"]) {
		const a = makeAnimal(bank, { species, seed: 3 });
		const uv = a.uv.slice(),
			at = a.at.slice();
		const eyes = eyelids(a);
		eyes.close(0, [1, -0.7]);
		expect(eyes.at).toEqual(at);
		expect(eyes.uv).not.toEqual(uv);
		for (let i = 0; i < a.at.length / 3; i++) {
			if (
				a.anat[5 * i + 3] !== 8 &&
				(eyes.uv[2 * i] !== uv[2 * i] || eyes.uv[2 * i + 1] !== uv[2 * i + 1])
			)
				throw Error("Gaze moved the coat");
		}
		eyes.close(1);
		const shut = eyes.at.slice();
		let widest = 0;
		for (let v = 0; v < a.at.length / 3; v++) {
			const offset = 3 * v;
			const shift = Math.abs(shut[offset + 1]! - at[offset + 1]!);
			if (a.anat[v * 5 + 3] === 8) widest = Math.max(widest, shift);
			else if (shift !== 0) throw Error("Blink changed the body");
		}
		expect(widest).toBeGreaterThan(0.02 * a.shoulderHeight);
		expect(eyes.uv).not.toEqual(uv);
		eyes.close(0.33);
		eyes.close(1);
		expect(eyes.at).toEqual(shut);
		eyes.close(0);
		expect(eyes.at).toEqual(at);
		expect(eyes.uv).toEqual(uv);
		expect(a.uv).toEqual(uv);
		expect(a.at).toEqual(at);
	}
});

test("sharp reversals stay localized at the front leg sockets", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	// Compare the geometric face normals across each welded edge once.
	// Both triangles must be on the upper portion of the forelimb.

	for (const species of ["shiba", "cat"])
		for (const pose of ["stand", "lie", "sit"] as const) {
			const a = makeAnimal(bank, {
				species,
				sex: species === "cat" ? -0.5 : 0.6,
				pose,
				shoulderHeight: 1,
			});
			const f = bank.families[a.family];
			const edges = new Map<number, Vector3>();
			let folds = 0;
			for (let i = 0; i < a.skin.length; i += 3) {
				const ids = a.skin.subarray(i, i + 3);
				if (
					!ids.every(
						(v) =>
							[4, 5].includes(a.anat[v * 5 + 3]!) && a.anat[v * 5 + 2]! <= 0.53,
					)
				)
					continue;
				const p = new Vector3().fromArray(a.at, 3 * ids[0]!);
				const n = new Vector3()
					.fromArray(a.at, 3 * ids[1]!)
					.sub(p)
					.cross(new Vector3().fromArray(a.at, 3 * ids[2]!).sub(p));
				for (let k = 0; k < 3; k++) {
					const u = f.same[ids[k]!]!,
						v = f.same[ids[(k + 1) % 3]!]!;
					const key = Math.min(u, v) * f.corners + Math.max(u, v);
					const prior = edges.get(key);
					if (prior && n.dot(prior) < 0) folds++;
					edges.set(key, n);
				}
			}
			expect(folds, species + " " + pose).toBeLessThanOrEqual(
				{ stand: 5, lie: 15, sit: 19 }[pose],
			);
		}
});

test("a stopping walk plants the last steps in world space and stays planted through the next breath", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["golden", "shiba", "dachshund", "deer"]) {
		const {
			rest,
			family,
			shoulderHeight: h,
		} = makeAnimal(bank, { species, seed: 12, sex: 0.6 });
		const walk = buildMotion("walk", rest, family, h);
		const stride = walk.speed * walk.seconds;
		const stop = 4.63;
		if (species === "golden") expect(stride / h).toBeGreaterThan(1);
		const placed = new Map<string, Vector3>();
		let previous = -Infinity;
		for (let i = 0; i <= 512; i++) {
			const cycle = 2 + i / 128;
			const forward = walkDistance(cycle, stop) * stride;
			expect(forward).toBeGreaterThanOrEqual(previous);
			previous = forward;
			const st = walkPose(rest, h, stride, cycle, stop, Math.sin(cycle * 2.5));
			const fk = rotateBoneChain(rest, st.rotations);
			for (const { toe, phase } of legs) {
				const p = new Vector3().fromArray(fk.positions, 3 * BONE_INDEX[toe]);
				p.z += forward;
				p.y += st.rootOffsetY;
				expect(p.y / h).toBeGreaterThan(-0.001);
				if ((cycle + phase) % 1 > walkDuty && cycle < stop) {
					placed.delete(toe);
					continue;
				}
				if (!placed.has(toe)) placed.set(toe, p);
				expect(Math.abs(p.y) / h).toBeLessThan(0.001);
				expect(p.distanceTo(placed.get(toe)!) / h).toBeLessThan(0.001);
			}
		}
	}
});
test("walk and idle match across the loop and the toe leaves the ground without a jerk in speed", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const {
		rest,
		family,
		shoulderHeight: h,
	} = makeAnimal(bank, { species: "golden", seed: 12 });
	for (const kind of ["walk", "idle"] as const) {
		const m = buildMotion(kind, rest, family, h);
		const samples = (phase: number) => {
			const st = m.at(phase * m.seconds);
			return rotateBoneChain(rest, st.rotations).positions.map(
				(v, i) => v + (i % 3 === 1 ? st.rootOffsetY : 0),
			);
		};
		const a = samples(0),
			b = samples(1);
		for (let i = 0; i < a.length; i++)
			expect(Math.abs(a[i]! - b[i]!) / h).toBeLessThan(1e-5);
		if (kind === "idle") continue;
		const epsilon = 0.0005;
		for (const { phase, toe } of legs) {
			for (const x of [0, walkDuty]) {
				const left = samples(x - phase - epsilon),
					right = samples(x - phase + epsilon);
				const j = BONE_INDEX[toe] * 3 + 2;
				const speed =
					(right[j]! - left[j]!) / (2 * epsilon * m.seconds) + m.speed;
				expect(Math.abs(speed) / m.speed).toBeLessThan(0.01);
			}
		}
	}
});

test("dog moods loop, keep stance feet planted and work on short legs", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["golden", "dachshund", "shiba"]) {
		const a = makeAnimal(bank, { species, seed: 12, sex: 0.6 });
		const { rest, shoulderHeight: h } = a;
		for (const name of moods) {
			const clip = buildMoodMotion(a, name);
			const sample = (cycle: number) => {
				const f = clip.at(cycle * clip.seconds);
				return rotateBoneChain(rest, f.rotations).positions.map(
					(v, i) => v + (i % 3 === 1 ? f.rootOffsetY : 0),
				);
			};
			const start = sample(0),
				end = sample(1);
			for (let i = 0; i < start.length; i++)
				expect(Math.abs(start[i]! - end[i]!) / h).toBeLessThan(1e-5);
			const planted = new Map<string, Vector3>();
			for (let i = 0; i <= 64; i++) {
				const cycle = i / 64;
				const pos = sample(cycle);
				for (const { toe, phase } of legs) {
					const p = new Vector3().fromArray(pos, 3 * BONE_INDEX[toe]);
					p.z += cycle * clip.speed * clip.seconds;
					expect(p.y / h).toBeGreaterThan(-0.001);
					if (name !== "play" && (cycle + phase) % 1 > walkDuty) {
						planted.delete(toe);
						continue;
					}
					if (!planted.has(toe)) planted.set(toe, p);
					expect(p.distanceTo(planted.get(toe)!) / h).toBeLessThan(0.001);
					expect(Math.abs(p.y) / h).toBeLessThan(0.001);
				}
			}
			expect(sample(0)).toEqual(start);
		}
	}
});

test("prance lifts the wrists, anger and sadness carry the tail differently, play bows", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const a = makeAnimal(bank, { species: "golden", seed: 12, sex: 0.6 });
	const { rest, shoulderHeight: h } = a;
	const walk = buildMotion("walk", rest, a.family, h);
	const height = (
		clip: Pick<typeof walk, "at" | "seconds">,
		bone: number,
		cycle: number,
	) => {
		const f = clip.at(clip.seconds * cycle);
		return (
			(rotateBoneChain(rest, f.rotations).positions[3 * bone + 1]! +
				f.rootOffsetY) /
			h
		);
	};
	const peak = (clip: Pick<typeof walk, "at" | "seconds">) =>
		Math.max(
			...Array.from({ length: 64 }, (_, i) =>
				height(clip, BONE_INDEX.front_toe_l, i / 64),
			),
		);
	const joy = buildMoodMotion(a, "joy"),
		half = buildMoodMotion(a, "joy", 0.5);
	expect(peak(buildMoodMotion(a, "joy", 0))).toBeCloseTo(peak(walk), 6);
	expect(peak(half)).toBeGreaterThan(peak(walk));
	expect(peak(half)).toBeLessThan(peak(joy));
	expect(peak(joy)).toBeGreaterThan(2 * peak(walk));
	const angry = buildMoodMotion(a, "anger"),
		sad = buildMoodMotion(a, "sadness");
	expect(sad.speed).toBeLessThan(angry.speed);
	expect(
		height(angry, BONE_INDEX.tail5, 0.5) - height(sad, BONE_INDEX.tail5, 0.5),
	).toBeGreaterThan(0.4);
	const bow = buildMoodMotion(a, "play");
	expect(bow.speed).toBe(0);
	expect(
		height(bow, BONE_INDEX.upper_arm_l, 0) -
			height(bow, BONE_INDEX.upper_arm_l, 0.5),
	).toBeGreaterThan(0.15);
	expect(height(bow, BONE_INDEX.pelvis, 0.5)).toBeGreaterThan(0.75);
	const face = eyelids(a);
	const mouth = a.pieces.find((p) => p.name === "muzzle")!.at;
	face.close(0, undefined, angry.at(0).expression);
	const squint = face.at.slice();
	const frown = face.detail(mouth);
	face.close(0, undefined, joy.at(0).expression);
	expect(face.at).not.toEqual(squint);
	expect(face.detail(mouth)).not.toEqual(frown);
	face.close(0);
	expect(face.at).toEqual(a.at.slice());
	expect(face.detail(mouth)).toBe(mouth);
});

test("wildlife portraits keep eyes on the skull, coat tips above ground and separate horn profiles", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const head = 3 * BONE_INDEX.head;
	for (const species of ["tiger", "lion", "goat", "sheep"]) {
		const asked = { species, seed: 12, sex: 1 };
		const a = makeAnimal(bank, asked);
		const h = a.shoulderHeight;
		const piece = (name: string) => a.pieces.find((p) => p.name === name)!;
		expect(a.portrait).toEqual(a.at);
		expect(piece("guard_hairs").coatUV).toBe(true);
		const eye = a.eye[0]! * 3;
		const orbitY = (a.at[eye + 1]! - a.rest.tail[head + 1]!) / h;
		expect(orbitY).toBeGreaterThan(a.family === "ungulate" ? 0.12 : 0.07);
		const blink = eyelids(a);
		blink.close(1);
		expect(Math.abs(blink.at[eye + 1]! - a.at[eye + 1]!)).toBeLessThan(
			0.03 * h,
		);
		blink.close(0);
		expect(blink.at[eye]).toBeCloseTo(a.at[eye]!, 5);
		if (a.family === "ungulate") {
			const horn = piece(species + "_horns");
			let reach = 0,
				top = 0,
				low = Infinity;
			for (let i = 0; i < horn.at.length; i += 3) {
				reach = Math.max(reach, Math.abs(horn.at[i]!) / h);
				top = Math.max(top, horn.at[i + 1]!);
				low = Math.min(low, horn.at[i + 1]!);
			}
			expect(top).toBeGreaterThan(
				a.rest.head[BONE_INDEX.ear_l_1 * 3 + 1]! + 0.06 * h,
			);
			if (species === "sheep") {
				expect(reach).toBeGreaterThan(0.2);
				expect(low).toBeLessThan(a.at[eye + 1]!);
			} else expect(low).toBeGreaterThan(a.at[eye + 1]!);
		}
		const free =
			species === "lion"
				? "mane"
				: species === "goat"
					? "goat_beard"
					: species === "sheep"
						? "fleece"
						: "vibrissae";
		expect(piece(free).at.length).toBeGreaterThan(0);
		const lie = makeAnimal(bank, { ...asked, pose: "lie" });
		const tips = lie.pieces.find((p) => p.name === free)!;
		let min = Infinity;
		for (let i = 1; i < tips.at.length; i += 3)
			min = Math.min(min, tips.at[i]!);
		expect(min / h).toBeGreaterThan(-0.001);
		if (species === "lion") {
			const sit = makeAnimal(bank, { ...asked, pose: "sit" });
			const tail = sit.pieces.find((p) => p.name === "tail_tuft")!;
			expect(tail.at.every((v, i) => i % 3 !== 1 || v >= -0.001 * h)).toBe(
				true,
			);
		}
		const bare = makeAnimal(bank, {
			...asked,
			coat: { mane: 0, beard: 0, wool: 0, whiskers: 0 },
			horns: { amount: 0 },
		});
		expect(
			bare.pieces.some((p) => p.name === free || p.name.endsWith("_horns")),
		).toBe(false);
	}
	const female = makeAnimal(bank, { species: "lion", seed: 12, sex: -1 });
	expect(female.pieces.some((p) => p.name === "mane")).toBe(false);
});

test("ungulate profiles taper to the muzzle and the horns clear both ears during growth", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	function earGap(a: ReturnType<typeof makeAnimal>, horn: Float32Array) {
		let min = Infinity;
		// The root is part of the scalp. Sample the pinna beyond the
		// first third, where it must clear even a half-grown horn.
		for (let v = 0; v < a.at.length / 3; v++) {
			if (a.anat[5 * v + 3] !== 2 || a.anat[5 * v + 2]! < 0.34) continue;
			const x = a.at[3 * v]!,
				y = a.at[3 * v + 1]!,
				z = a.at[3 * v + 2]!;
			for (let j = 0; j < horn.length; j += 3) {
				const dx = x - horn[j]!,
					dy = y - horn[j + 1]!,
					dz = z - horn[j + 2]!;
				min = Math.min(min, dx * dx + dy * dy + dz * dz);
			}
		}
		return Math.sqrt(min) / a.shoulderHeight;
	}
	for (const species of ["deer", "goat", "sheep"]) {
		const amounts = species === "sheep" ? [0.34, 0.5, 0.6, 0.75, 1] : [1];
		for (const amount of amounts) {
			const a = makeAnimal(bank, {
				species,
				seed: 12,
				sex: 1,
				horns: { amount },
			});
			const horn = a.pieces.find(
				(p) => p.name === (species === "deer" ? "antlers" : species + "_horns"),
			)!;
			const gap = earGap(a, horn.at);
			expect(gap).toBeFinite();
			expect(gap).toBeGreaterThan(0.012);
			const eye = a.eye[0]! * 3;
			let muzzle = 0,
				chin = Infinity;
			for (let i = 0; i < a.at.length; i += 3) {
				const k = (i / 3) * 5;
				if (a.anat[k + 3] !== 1 || a.anat[k]! < 0.976) continue;
				muzzle = Math.max(muzzle, Math.abs(a.at[i]!));
				chin = Math.min(chin, a.at[i + 1]!);
			}
			expect(muzzle / a.at[eye]!).toBeGreaterThan(0.48);
			expect(muzzle / a.at[eye]!).toBeLessThan(0.79);
			expect((a.at[eye + 1]! - chin) / a.shoulderHeight).toBeGreaterThan(0.15);
		}
	}
});

test("antlers grow branches with age and respect the explicit tine count", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	function antlers(sex: number, age: number, tines = 4) {
		const a = makeAnimal(bank, {
			species: "deer",
			seed: 12,
			sex,
			age,
			horns: { tines },
		});
		return a.pieces.find((p) => p.name === "antlers")?.index.length ?? 0;
	}
	expect(antlers(-1, 1)).toBe(0);
	expect(antlers(1, 0.3)).toBe(0);
	const spike = antlers(1, 1, 0);
	expect(spike).toBeGreaterThan(0);
	const branch = antlers(1, 1, 1);
	expect(branch).toBeGreaterThan(spike);
	expect(antlers(1, 1)).toBeGreaterThan(branch);
	expect(antlers(1, 0.61)).toBeLessThan(antlers(1, 1));
});

test("big cat skulls narrow from the orbit to the jaw, independently of the mane", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const variations: Record<string, number>[] = [
		{},
		{ skull_wide: 0.54, muzzle_len: -0.24, eye_size: 0.29 },
		{ skull_wide: -0.28, eye_size: -0.15 },
		{ skull_wide: 1.2, muzzle_wide: 1.2, muzzle_len: 1.2 },
	];
	for (const [species, sex] of [
		["tiger", 1],
		["lion", 1],
		["lion", -1],
	] as const) {
		for (const dials of variations) {
			const a = makeAnimal(
				bank,
				{ species, seed: 12, sex, dials, coat: { mane: 0 } },
				{ includePieces: false },
			);
			const eye = 3 * a.eye[0]!;
			const h = a.shoulderHeight;
			// Sample only the cranium, excluding ears and neck. With the
			// original double bulge the cheek approached the width at the
			// eye and extended more than twice the half eye spacing.
			function width(below: number) {
				let span = 0;
				for (let v = 0; v < a.at.length / 3; v++) {
					if (a.anat[5 * v + 3] !== 1 || a.anat[5 * v]! <= 0.838) continue;
					const dy = (a.at[eye + 1]! - a.at[3 * v + 1]!) / h;
					if (Math.abs(dy - below) < 0.01)
						span = Math.max(span, Math.abs(a.at[3 * v]!));
				}
				return span;
			}
			const arch = width(0.001),
				cheek = width(0.081),
				jaw = width(0.161);
			const broad = dials.skull_wide === 1.2;
			expect(arch).toBeGreaterThan(a.at[eye]! * 1.75);
			expect(cheek / arch).toBeLessThan(broad ? 0.97 : 0.92);
			expect(cheek / a.at[eye]!).toBeLessThan(broad ? 2.4 : 2.1);
			expect(jaw).toBeGreaterThan(0.48 * arch);
			expect(jaw).toBeLessThan(0.89 * cheek);
		}
	}
});

test("small animal heights survive JSON round trips without applying juvenile scaling twice", () => {
	for (const [species, shoulderHeight] of [
		["rabbit", 0.18],
		["squirrel", 0.085],
		["mouse", 0.038],
	] as const) {
		const request = { species, shoulderHeight, age: 0.35, seed: 12 };
		const saved = understood(JSON.parse(JSON.stringify(request)));
		expect(saved.shoulderHeight).toBe(shoulderHeight);
		expect(settled(saved).shoulderHeight).toBe(settled(request).shoulderHeight);
	}
});

test("woodland animals have distinct silhouettes and interpolate their finished shapes", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	const make = (species: string, age = 1) =>
		makeAnimal(bank, { species, seed: 12, age, shoulderHeight: 1 });
	const rabbit = make("rabbit"),
		squirrel = make("squirrel"),
		mouse = make("mouse");
	const ear = (a: typeof rabbit) =>
		a.rest.tail[3 * BONE_INDEX.ear_l_3 + 1]! -
		a.rest.head[3 * BONE_INDEX.ear_l_1 + 1]!;
	expect(ear(rabbit)).toBeGreaterThan(ear(mouse) * 1.8);
	const end = 3 * BONE_INDEX.tail5;
	expect(squirrel.rest.tail[end + 1]!).toBeGreaterThan(1.4);
	expect(mouse.rest.tail[end + 2]!).toBeLessThan(-1.9);
	expect(rabbit.rest.tail[end + 2]!).toBeGreaterThan(-0.6);
	expect(make("boar").pieces.some((p) => p.name === "tusks")).toBe(true);
	expect(make("boar", 0.34).pieces.some((p) => p.name === "tusks")).toBe(false);
	const fox = make("fox"),
		tanuki = make("tanuki");
	expect(fox.rest.tail[end + 2]!).toBeLessThan(
		tanuki.rest.tail[end + 2]! - 0.4,
	);
	const half = makeAnimal(bank, {
		...between("fox", "tanuki", 0.5),
		seed: 12,
		shoulderHeight: 1,
	});
	let error = 0;
	for (let i = 0; i < half.at.length; i++)
		error = Math.max(
			error,
			Math.abs(half.at[i]! - (fox.at[i]! + tanuki.at[i]!) / 2),
		);
	expect(error).toBeLessThan(1e-5);
});

test("rabbit ears rise above a compact head and tanuki ears stay close to the crown", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["rabbit", "tanuki"]) {
		for (const age of [1, 0.35]) {
			const { at, skin, anat } = makeAnimal(
				bank,
				{ species, seed: 12, age },
				{ includePieces: false },
			);
			// Measure the head separately from the ears and guard hairs. Use
			// the trunk between the hip and shoulder to normalise for age.
			let crown = -Infinity,
				jaw = Infinity,
				ear = -Infinity,
				back = -Infinity,
				belly = Infinity;
			for (const i of skin) {
				const part = anat[5 * i + 3]!,
					u = anat[5 * i]!,
					y = at[3 * i + 1]!;
				if (part === 1 && u >= 0.86) {
					crown = Math.max(crown, y);
					jaw = Math.min(jaw, y);
				}
				if (part === 2) ear = Math.max(ear, y);
				if (part === 0 && u >= 0.25 && u <= 0.58) {
					back = Math.max(back, y);
					belly = Math.min(belly, y);
				}
			}
			const head = crown - jaw;
			expect(head / (back - belly)).toBeGreaterThan(0.51);
			if (species === "rabbit") {
				expect(head / (back - belly)).toBeLessThan(0.66);
				expect((ear - crown) / head).toBeGreaterThan(0.9);
			} else {
				expect(head / (back - belly)).toBeLessThan(0.76);
				expect((ear - crown) / head).toBeGreaterThan(0.06);
				expect((ear - crown) / head).toBeLessThan(0.2);
			}
		}
	}
});

test("woodland heads project forward from the eyes and retain a deep, tapered muzzle", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["tanuki", "boar", "rabbit", "squirrel", "mouse"]) {
		for (const age of [0.35, 1]) {
			const a = makeAnimal(
				bank,
				{ species, age, seed: 12 },
				{ includePieces: false },
			);
			const { at, rest, anat, skin } = a;
			const eye = 3 * a.eye[0]!,
				nose = 3 * BONE_INDEX.head;
			const y = rest.tail[nose + 1]!,
				z = rest.tail[nose + 2]!;
			const drop = at[eye + 1]! - y,
				reach = z - at[eye + 2]!;
			// In profile, a short, steep bridge makes the face look crushed.
			expect(drop).toBeGreaterThan(0.1 * a.shoulderHeight);
			expect(reach).toBeGreaterThan(1.25 * drop);
			let cheek = 0,
				muzzle = 0,
				lower = Infinity,
				upper = -Infinity;
			for (const i of skin) {
				if (anat[i * 5 + 3] !== 1) continue;
				const depth = (z - at[3 * i + 2]!) / reach,
					width = Math.abs(at[3 * i]!);
				if (depth > 1.12 && depth < 1.85) cheek = Math.max(cheek, width);
				if (depth > 0.225 && depth < 0.59) {
					muzzle = Math.max(muzzle, width);
					lower = Math.min(lower, at[3 * i + 1]!);
					upper = Math.max(upper, at[3 * i + 1]!);
				}
			}
			// Inspect the unpainted skin from above and below the nose.
			expect(muzzle / cheek).toBeGreaterThan(0.3);
			expect(muzzle / cheek).toBeLessThan(0.865);
			expect(upper - lower).toBeGreaterThan(drop);
			expect(y - lower).toBeGreaterThan(drop * 0.4);
		}
	}
});

test("woodland nape and throat advance from the shoulders to the skull without folding back", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of [
		"fox",
		"tanuki",
		"boar",
		"rabbit",
		"squirrel",
		"mouse",
	]) {
		const {
			at,
			anat,
			skin,
			shoulderHeight: h,
		} = makeAnimal(bank, { species, seed: 12 }, { includePieces: false });
		const ids = Array.from(new Set(skin)).filter((i) => anat[i * 5 + 3]! < 2);
		for (const angle of [0, Math.PI]) {
			// Follow the dorsal and ventral meridians separately. A folded
			// throat can be invisible in the projection of the upper silhouette.
			const profile = [0.63, 0.67, 0.7, 0.73, 0.77, 0.8, 0.84].map((u) => {
				const distance = (i: number) =>
					24 * Math.abs(anat[i * 5]! - u) + Math.abs(anat[i * 5 + 1]! - angle);
				const v = ids.reduce((a, b) => (distance(a) < distance(b) ? a : b));
				return [at[v * 3 + 1]! / h, at[v * 3 + 2]! / h] as const;
			});
			for (let i = 1; i < profile.length; i++) {
				const [y, z] = profile[i]!,
					[lastY, lastZ] = profile[i - 1]!;
				expect(z).toBeGreaterThan(lastZ);
				expect(Math.abs(y - lastY)).toBeLessThan(0.17);
			}
		}
	}
});

test("woodland resting and feeding keep the muzzle above the floor and folded legs on it", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of [
		"fox",
		"tanuki",
		"boar",
		"rabbit",
		"squirrel",
		"mouse",
	]) {
		const a = makeAnimal(bank, { species, seed: 12 }, { includePieces: false });
		const h = a.shoulderHeight;
		for (const motion of [
			buildMotion("sit", a.rest, a.family, h),
			buildLieMotion(a.rest, a.family, h),
			buildMotion("graze", a.rest, a.family, h),
		]) {
			for (const phase of [0, 0.125, 0.25, 0.375, 0.75]) {
				const { rotations, rootOffsetY } = motion.at(phase * motion.seconds);
				const fk = rotateBoneChain(a.rest, rotations);
				const skin = applyAffineLBS(a.at, a.of, a.hold, fk.matrices);
				const low = Array<number>(8).fill(Infinity);
				for (let i = 0; i < skin.length / 3; i++) {
					const part = a.anat[5 * i + 3]!;
					if (part >= 8) continue;
					low[part] = Math.min(
						low[part]!,
						(skin[3 * i + 1]! + rootOffsetY) / h,
					);
				}
				expect(low[1]).toBeGreaterThan(0);
				for (const foot of low.slice(4))
					expect(Math.abs(foot)).toBeLessThan(0.012);
			}
		}
	}
});

test("hop releases the front paws first, rear keeps both hind toes planted and both loop", async () => {
	const bank = readAnimalBank(await Bun.file(BIN_PATH).bytes());
	for (const species of ["rabbit", "squirrel", "mouse"]) {
		const a = makeAnimal(bank, { species, seed: 12 }, { includePieces: false });
		const h = a.shoulderHeight;
		for (const action of smallMotions) {
			const m = smallMotion(a, action);
			expect(m.at(0)).toEqual(m.at(m.seconds));
			for (let step = 0; step <= 64; step++) {
				const t = step / 64;
				const frame = m.at(t * m.seconds);
				const p = rotateBoneChain(a.rest, frame.rotations).positions;
				for (const { toe, front } of legs) {
					const j = 3 * BONE_INDEX[toe];
					const height = (p[j + 1]! + frame.rootOffsetY) / h;
					expect(height).toBeGreaterThan(-0.002);
					if (!front && (action === "rear" || t <= 0.268 || t >= 0.763)) {
						expect(Math.abs(height)).toBeLessThan(0.001);
						expect(Math.abs(p[j + 2]! - a.rest.head[j + 2]!)).toBeLessThan(
							0.001 * h,
						);
					}
					if (step === 30 && (action === "hop" || front))
						expect(height).toBeGreaterThan(0.5);
					if (action === "hop" && step === 16 && front)
						expect(height).toBeGreaterThan(0.05);
					if (action === "hop" && step === 42) {
						if (front) expect(Math.abs(height)).toBeLessThan(0.003);
						else expect(height).toBeGreaterThan(0.08);
					}
				}
			}
		}
	}
});
