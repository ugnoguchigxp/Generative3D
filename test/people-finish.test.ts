/** How people are finished: mouths that speak, brows, whiskers, chins, knots and hair. In numbers alone. */
import { expect, test } from "bun:test";
import type { SkinnedMesh } from "three";
import { settled } from "../src/people/asked";
import type { Asked } from "../src/people/asked";
import { kinds } from "../src/people/choices";
import { inked, linesBeside, mouthOf } from "../src/people/face-lines";
import { finishOf } from "../src/people/finish";
import { faceYears } from "../src/people/growth";
import { hollowed, zones } from "../src/people/head";
import { faceOf } from "../src/people/numbers";
import { paints } from "../src/people/paint";
import { misasked } from "../scripts/play/asked";
import { facing, shapes, weights } from "../src/acting/faces";
import { castOf, createActors } from "../src/acting/index";
import { actor, dresser, pictures, relaxedLips } from "../src/people";
import { moods } from "../src/play";
import type { Around } from "../src/player";
import { speechAt } from "../src/play/speech";
import { make, middling, model } from "./people.fixture";

// (What is painted on cloth is of no matter here, and jsdom paints nothing.)
HTMLCanvasElement.prototype.getContext = (() =>
	new Proxy({}, { get: () => () => ({}), set: () => true })) as never;

test("every opening title keeps the lips together, even for a cast member who normally laughs", () => {
	const actors = createActors(model);
	const asked = {
		seed: 12,
		age: 11,
		mood: { laugh: 0.8, pout: 0.6 },
		wear: { top: "tee", over: "none", blocks: "none", bottomBlocks: "none" },
	};
	const around = { groundAt: () => 0, still: true } as unknown as Around;
	const { lip2, lip3 } = model.marks;
	for (const mood of moods) {
		const hero = actors.person(asked, mood);
		const skin = hero.object.getObjectByProperty(
			"isSkinnedMesh",
			true,
		) as SkinnedMesh;
		const positions = skin.geometry.getAttribute("position");
		const inside = hero.object.getObjectByName("mouth")!;
		for (const second of [0, 1.4, 4.95]) {
			hero.stand(
				{
					at: [0, 0],
					yaw: 0.05,
					feels: { mood, before: mood, how: 1, since: second + 1 },
				},
				second,
				around,
			);
			expect(inside.visible).toBe(false);
			expect(positions.getY(lip2!)).toBeCloseTo(positions.getY(lip3!), 5);
		}
		hero.dispose();
	}
	// The same actor in the story still has their original open laugh.
	const inStory = actors.person(asked);
	expect(inStory.object.getObjectByName("mouth")!.visible).toBe(true);
	inStory.dispose();
});

test("thin lips keep a visible edge in the title and full lips keep their profile", () => {
	const { lip1, lip4, subnasale } = model.marks;
	function profile(mouth: string, poster = false) {
		const person = castOf({
			seed: 127,
			sex: 1,
			age: 25,
			portrait: true,
			kinds: { mouth },
			face: { mouthWide: 0.3 },
			mood: {},
		});
		const { at } = make(poster ? relaxedLips(person) : person);
		const z = (v: number) => at[3 * v + 2]!;
		return {
			height: at[3 * lip1! + 1]! - at[3 * lip4! + 1]!,
			projection: Math.max(z(lip1!), z(lip4!)) - z(subnasale!),
		};
	}
	const thin = profile("thin", true);
	const full = profile("full", true);
	expect(thin.height).toBeGreaterThan(profile("thin").height);
	expect(thin.height).toBeLessThan(full.height);
	expect(full.height).toBeLessThan(profile("full").height);
	for (const kind of ["full", "pouting", "forward"])
		expect(profile(kind, true).projection).toBeLessThan(
			profile(kind).projection,
		);
	expect(profile("wide", true)).toEqual(profile("wide"));
});

test("a mouth that speaks opens without a smile, and an “oh” is narrower than an “ah”", () => {
	const person = settled({ seed: 4, age: 30 });
	const { drawing } = make(person);
	const of = (mood: typeof person.mood) =>
		mouthOf({ ...person, mood }, drawing);
	const [still, ah, oh] = [of({}), of({ ah: 1 }), of({ oh: 1 })];
	expect([still.speaks, ah.speaks, oh.speaks]).toEqual([0, 1, 1]);
	expect(still.gape).toBe(0);
	expect(ah.gape).toBeGreaterThan(2 * oh.gape);
	expect(oh.gape).toBeGreaterThan(0);
	expect(oh.wide).toBeLessThan(0.75 * ah.wide);
	// As far as it is open its corners go up less than half as much as those of the mouth that speaks now.
	const now = of({ laugh: 0.42 });
	expect(ah.rise / ah.gape).toBeLessThan((0.5 * now.rise) / now.gape);
	expect([ah.rest, oh.rest]).toEqual([still.wide, still.wide]);
});

test("while they speak the lines on the cheeks stay where they are", () => {
	const person = settled({ seed: 12, sex: -1, age: 70 });
	const { drawing } = make(person);
	const written = (mood: typeof person.mood) => {
		const out = paints(model).flat.skin.uniforms.lines!.value as {
			toArray(): number[];
		}[];
		inked(out as never, { ...person, mood }, drawing);
		return out.map((it) => it.toArray());
	};
	const [still, ah] = [written({}), written({ ah: 1 })];
	// The seam belongs to the lips. No second outline on the cheek.
	expect(ah).toEqual(still);
});

test("the lips part on the mesh and rounded vowels keep the corners and profile", () => {
	const { rig, dress, shut } = dresser(model);
	const one = actor(model, rig, pictures());
	const { lip1, lip2, lip3, lip4, mouth_l, mouth_r } = model.marks;
	for (const [age, mouth] of [
		[11, "wide"],
		[32, "small"],
	] as const) {
		const p = castOf({
			seed: 612,
			age,
			portrait: true,
			kinds: { mouth },
			mood: {},
		});
		const dressed = dress(p);
		one.show(dressed, shut(p));
		const differ = shapes(make, p, model);
		const face = facing(one, p, dressed.made.at, differ);
		const pose = (letter: string) => {
			const says = speechAt(0.1, 0.3, "z".repeat(15), letter.repeat(15));
			const much = weights({ says }, p.seed);
			face(0, much, says.mouth!.spread);
			// Measure the actual skin with the same relative morphs as the GPU.
			const skin = one.skinAt();
			const mm = (v: number, axis: number) => {
				const i = 3 * v + axis;
				return (
					1000 *
					differ.reduce((sum, by, j) => sum + by[i]! * much[j]!, skin[i]!)
				);
			};
			const gap = mm(lip2!, 1) - mm(lip3!, 1);
			expect(gap).toBeCloseTo(one.paints.opening().gape, 1);
			expect(one.mouth.visible).toBe(gap > 1);
			if (one.mouth.visible) {
				const head = rig.names.indexOf("head");
				const inside =
					one.mouth.position.z + dressed.made.joints[3 * head + 2]!;
				expect(1000 * inside).toBeLessThan(mm(lip1!, 2));
			}
			return {
				gap,
				span: mm(mouth_l!, 0) - mm(mouth_r!, 0),
				top: mm(lip1!, 2),
				bottom: mm(lip4!, 2),
			};
		};
		const closed = pose("m"),
			ah = pose("a"),
			u = pose("u"),
			oh = pose("o");
		expect(closed.gap).toBeCloseTo(0, 1);
		expect(ah.gap).toBeGreaterThan(oh.gap);
		expect(oh.gap).toBeGreaterThan(u.gap);
		expect(u.gap).toBeGreaterThan(1);
		for (const rounded of [u, oh]) {
			expect(rounded.span).toBeGreaterThan(0.9 * closed.span);
			expect(rounded.top - closed.top).toBeLessThan(1);
			expect(rounded.bottom - closed.bottom).toBeLessThan(1);
		}
		expect(pose("m")).toEqual(closed);
	}
});

test("a syllable has a whole mouth, not half of one, and leaves the cheeks of who is glad alone", () => {
	const { rig, dress, shut } = dresser(model);
	const person = castOf({ seed: 12, sex: 1, age: 70 });
	const dressed = dress(person);
	const one = actor(model, rig, pictures());
	one.show(dressed, shut(person));
	const face = facing(
		one,
		person,
		dressed.made.at,
		shapes(make, person, model),
	);
	const { speaks, lines, mouth } = one.paints.flat.skin.uniforms as unknown as {
		speaks: { value: number };
		lines: { value: { toArray(): number[] }[] };
		mouth: { value: { x: number; z: number } };
	};
	const feels = { mood: "glad", before: "glad", how: 1 } as const;
	const beside = () =>
		lines.value.slice(-linesBeside * 3).flatMap((it) => it.toArray());
	face(0, weights({ feels }, 1));
	const [silent, cheeks] = [speaks.value, beside()];
	expect(silent).toBe(0);
	const said = Array.from({ length: 36 }, (_, i) => {
		face(0, weights({ feels, says: { since: 0.2 + i / 24, long: 2 } }, 1));
		expect(beside()).toEqual(cheeks);
		return { speaks: speaks.value, gape: mouth.value.z };
	});
	const open = said.filter(({ gape }) => gape > 1);
	expect(open.length).toBeGreaterThan(10);
	for (const it of open) expect(it.speaks).toBeWithin(0.75, 1.001);
	const posed = (letter: string) => {
		const says = speechAt(0.1, 0.3, "z".repeat(15), letter.repeat(15));
		face(0, weights({ says }, 1), says.mouth!.spread);
		return { width: mouth.value.x, gape: mouth.value.z };
	};
	expect(posed("i").width).toBeGreaterThan(posed("e").width);
	expect(posed("e").width).toBeGreaterThan(posed("o").width);
	expect(posed("a").gape).toBeGreaterThan(posed("e").gape);
	expect(posed("o").gape).toBeGreaterThan(posed("u").gape);
	expect(posed("o").gape / posed("u").gape).toBeGreaterThan(1.5);
	expect(posed("o").width / posed("u").width).toBeWithin(0.9, 1.1);
	expect(posed("m").gape).toBe(0);
	// For a tool it is open less than twice as far as for a small laugh.
	face(0, weights({ gapes: 1 }, 1));
	expect(speaks.value).toBe(1);
	const { drawing } = make(person);
	const now = 1.9 * mouthOf({ ...person, mood: { laugh: 0.42 } }, drawing).gape;
	expect(mouth.value.z).toBeWithin(0.9 * now, 1.1 * now);
});

test("no face drives a forehead out through the hair before it", () => {
	const person = castOf({ seed: 1 });
	const { at } = make(person);
	const front = Array.from({ length: model.head }, (_, v) => v * 3).filter(
		(i) =>
			model.at[i + 1]! > 1.656 &&
			model.at[i + 1]! < 1.7 &&
			model.at[i + 2]! > 0.08,
	);
	/** Millimetres by which it comes away from the middle of the skull, where it does so most. */
	const most = (shape: Float32Array) =>
		Math.max(
			...front.map((i) => {
				const [x, z] = [at[i]!, at[i + 2]! - 0.02];
				const out = x * shape[i]! + z * shape[i + 2]!;
				return (out / Math.hypot(x, z)) * 1000;
			}),
		);
	for (const shape of shapes(make, person, model))
		expect(most(shape)).toBeLessThan(0.3);
});

test("a man has hair before his ears from about sixteen on, and no woman or child has", () => {
	const burns = (asked: Asked) => {
		const person = settled({ seed: 4, ...asked });
		const made = make(person);
		const paint = paints(model);
		paint.wear(person, made.at, made.drawing);
		return (paint.flat.skin.uniforms.line!.value as { w: number }).w;
	};
	expect(burns({ sex: 1, age: 30 })).toBe(1);
	expect(burns({ sex: 1, age: 17 })).toBeWithin(0.1, 0.9);
	expect(burns({ sex: 1, age: 12 })).toBe(0);
	expect(burns({ sex: -1, age: 30 })).toBe(0);
});

test("the hollows of the ears are in the ears, in both of them, and nowhere else", () => {
	const [plain, deep] = [zones(model), hollowed(model)];
	const { at } = middling();
	const sides = [0, 0];
	for (let i = 0; i < plain.length; i++) {
		if (plain[i] === deep[i]) continue;
		expect(i % 3).toBe(1);
		expect(plain[i]).toBeGreaterThan(0.4);
		expect(deep[i]! - plain[i]!).toBeWithin(0, 0.901);
		if (deep[i]! - plain[i]! > 0.5) sides[at[i - 1]! > 0 ? 1 : 0]!++;
	}
	expect(Math.min(...sides)).toBeGreaterThan(3);
});

test("a square face has no corners at its chin, and a jaw goes down with an “ah”", () => {
	const of = (made: { at: Float32Array }, name: string, k: number) =>
		made.at[model.marks[name as "chin"]! * 3 + k]! * 1000;
	/** Half the width of the face so far down from the lips, where it is widest. */
	const wide = ({ at }: { at: Float32Array }, chin: number) => {
		let most = 0;
		for (let v = 0; v < model.head; v++)
			if (
				model.at[v * 3 + 2]! > 0.085 &&
				Math.abs(at[v * 3 + 1]! * 1000 - chin) < 5
			)
				most = Math.max(most, Math.abs(at[v * 3]!) * 1000);
		return most;
	};
	const square = settled({
		seed: 9,
		sex: 1,
		age: 45,
		drawn: 0.57,
		likeness: 0.87,
		kinds: { contour: "square" },
	});
	// Beside the tip of it the face is well under half as wide as beside the lips.
	const own = make(square);
	expect(wide(own, of(own, "chin", 1))).toBeLessThan(
		0.42 * wide(own, of(own, "lip2", 1)),
	);
	const [shut, open] = [{}, { ah: 1 }].map((mood) =>
		make({ ...square, mood }),
	) as [typeof own, typeof own];
	expect(of(shut, "chin", 1) - of(open, "chin", 1)).toBeWithin(3, 9);
	expect(of(shut, "nosetip", 1)).toBeCloseTo(of(open, "nosetip", 1), 1);
});

test("a tie is tied in a round knot, and its cloth keeps to those corners that it has", () => {
	const person = castOf({
		seed: 3,
		sex: 1,
		age: 40,
		wear: { top: "shirt", over: "none", necklace: "tie" },
	});
	const { pieces } = dresser(model).dress(person);
	const { at } = pieces.find((it) => it.name === "tie")!;
	expect(at.every(Number.isFinite)).toBe(true);
	expect(at.length / 3).toBeWithin(200, 400);
});

test("the peaked mouth is retired even in old scripts and saved people", () => {
	const saved = {
		seed: 7125,
		sex: -1,
		age: 24,
		portrait: true,
		likeness: 0.64,
		kinds: { mouth: "bow" },
		face: { mouthWide: 0.52 },
	} satisfies Asked;
	expect(misasked(saved)).toEqual([]);
	expect(misasked({ kinds: { eyes: "bow" } })).not.toEqual([]);
	expect(kinds.mouth.map((k) => k.name)).not.toContain("bow");
	const person = castOf(saved);
	expect(person.kinds.mouth).toBe("soft");
	expect(settled(saved).kinds.mouth).toBe("soft");
	const old = { ...person, kinds: { ...person.kinds, mouth: "bow" } };
	const made = make(person);
	const fromOld = make(old);
	expect(fromOld.at).toEqual(made.at);
	expect(mouthOf(old, fromOld.drawing)).toEqual(mouthOf(person, made.drawing));
	expect(made.drawing.sizes.mouthHalf).toBeGreaterThan(0.37);
	for (const { name } of kinds.mouth) {
		const who = {
			...person,
			kinds: { ...person.kinds, mouth: name },
			mood: {},
		};
		const lip = mouthOf(who, made.drawing);
		expect(lip.bow).toBeLessThanOrEqual(made.drawing.half * 10);
		for (const lipBow of [-3, 3]) {
			const sculpted = { ...who, face: { ...who.face, lipBow } };
			expect(mouthOf(sculpted, made.drawing).bow).toBeWithin(
				0,
				made.drawing.half * 10,
			);
			expect(
				mouthOf({ ...sculpted, mood: { ah: 0.5 } }, made.drawing).bow,
			).toBe(0);
		}
	}
	for (const lipBow of [-3, 3]) {
		const { steps } = faceOf(model, { ...person, face: { lipBow } });
		expect(Math.abs(steps.lipBow!)).toBeLessThanOrEqual(0.55);
		expect(Math.sign(steps.lipBow!)).toBe(Math.sign(lipBow));
	}
});

test("upper and lower lips taper differently without moving the corners on speech", () => {
	const sample = (upper: number, lower: number, ah = 0) => {
		const p = castOf({
			seed: 612,
			age: 32,
			sex: -1,
			portrait: true,
			kinds: { mouth: "small" },
			face: { lipUpperFull: upper, lipLowerFull: lower, lipBow: 0 },
		});
		const made = make(p);
		const paint = paints(model);
		const speaking = { ...p, mood: { ah } };
		paint.wear(speaking, made.at, made.drawing);
		const { balance, lipped } = paint.flat.skin.uniforms;
		return {
			taper: (balance!.value as { z: number }).z,
			tint: (lipped!.value as { w: number }).w,
			...mouthOf(speaking, made.drawing),
		};
	};
	const top = sample(1, -1);
	const bottom = sample(-1, 1);
	expect(top.taper).toBeGreaterThan(0.15);
	expect(bottom.taper).toBeLessThan(-0.15);
	expect(top.rest).toBeCloseTo(bottom.rest);
	expect(sample(-1, -1).tint).toBeGreaterThan(0);
	const speaking = sample(-1, 1, 0.7);
	expect(speaking.taper).toBe(bottom.taper);
	expect(speaking.rest).toBeCloseTo(bottom.rest);
	expect(speaking.speaks).toBe(1);
	expect(speaking.wide).toBeLessThan(speaking.rest);
});

test("the seam of a thin lip leaves room for colour and disappears on a vowel", () => {
	const p = castOf({
		seed: 7061,
		age: 22,
		sex: -1,
		portrait: true,
		kinds: { mouth: "thin" },
		face: { lipUpperFull: -0.57, lipLowerFull: 0.71 },
	});
	const made = make(p);
	const sample = (full: number, ah: number) => {
		const who = { ...p, face: { ...p.face, lipUpperFull: full }, mood: { ah } };
		const paint = paints(model);
		paint.wear(who, made.at, made.drawing);
		const { lipSeam, lipped } = paint.flat.skin.uniforms;
		return {
			...mouthOf(who, made.drawing),
			tint: (lipped!.value as { w: number }).w,
			seam: lipSeam!.value as number,
		};
	};
	const thin = sample(-0.57, 0),
		full = sample(1, 0);
	expect(thin.upper).toBeGreaterThan(2 * thin.seam);
	expect(thin.upper).toBeLessThan(full.upper);
	expect(thin.tint).toBeGreaterThan(0.25);
	expect(thin.seam).toBeLessThan(0.65 * full.seam);
	expect(thin.rest).toBe(full.rest);
	const open = sample(-0.57, 0.68);
	expect(open.seam).toBe(0);
	expect(open.wide).toEqual(sample(1, 0.68).wide);
	expect(open.gape).toEqual(sample(1, 0.68).gape);
});

test("a surprised speaker rounds vowels without pinching the whole mouth shut", () => {
	const p = castOf({
		seed: 7125,
		age: 24,
		sex: -1,
		costume: "today.everyday",
		wear: { top: "hoodie", over: "none", blocks: "none" },
		kinds: { mouth: "bow" },
		mood: { smile: 0.27 },
	});
	const { rig, dress, shut } = dresser(model);
	const dressed = dress(p);
	const one = actor(model, rig, pictures());
	one.show(dressed, shut(p));
	const face = facing(one, p, dressed.made.at, shapes(make, p, model));
	const lip = one.paints.flat.skin.uniforms.mouth!.value as {
		x: number;
		z: number;
	};
	const rest = lip.x;
	const feels = { mood: "surprised", before: "calm", how: 1 } as const;
	const posed = (letter: string) => {
		const says = speechAt(0.1, 0.3, "z".repeat(15), letter.repeat(15));
		face(0, weights({ feels, says }, p.seed), says.mouth!.spread);
		return { width: lip.x / rest, open: lip.z };
	};
	const u = posed("u"),
		o = posed("o"),
		i = posed("i");
	expect(u.width).toBeWithin(0.7, 0.85);
	expect(o.width).toBeWithin(0.7, 0.85);
	expect(o.open).toBeGreaterThan(u.open);
	expect(o.open / u.open).toBeGreaterThan(1.15);
	expect(i.width).toBeGreaterThan(o.width);
	expect(posed("u")).toEqual(u);
});

test("a portrait lifts its cheeks on a smile and opens the jaw further on ah than oh", () => {
	const person = castOf({ seed: 7125, age: 32, sex: -1, portrait: true });
	const paint = paints(model);
	const sample = (mood: typeof person.mood) => {
		const p = { ...person, mood };
		const { at, drawing } = make(p);
		paint.wear(p, at, drawing);
		const cheek = paint.flat.skin.uniforms.cheek!.value as { y: number };
		return { chin: at[model.marks.chin! * 3 + 1]!, cheek: cheek.y };
	};
	const rest = sample({});
	const ah = sample({ ah: 1 });
	const oh = sample({ oh: 1 });
	expect(rest.chin - oh.chin).toBeGreaterThan(0);
	expect(rest.chin - ah.chin).toBeGreaterThan(3 * (rest.chin - oh.chin));
	expect(sample({ smile: 0.5 }).cheek).toBeGreaterThan(rest.cheek + 1);
	expect(sample({})).toEqual(rest);
	const { rig, dress, shut } = dresser(model);
	const one = actor(model, rig, pictures());
	const dressed = dress(person);
	one.show(dressed, shut(person));
	const face = facing(
		one,
		person,
		dressed.made.at,
		shapes(make, person, model),
	);
	const rounded = (vowel: string) => {
		const says = speechAt(0.1, 0.3, "z".repeat(15), vowel.repeat(15));
		face(0, weights({ says }, person.seed), says.mouth!.spread);
		return one.paints.flat.skin.uniforms.rounded!.value as number;
	};
	const round = rounded("o");
	expect(round).toBeGreaterThan(rounded("a"));
	expect(rounded("m")).toBe(0);
	expect(rounded("o")).toBe(round);
});

test("the lips of the body reach as far as a small mouth is drawn", () => {
	const { mouth_l, mouth_r } = model.marks;
	for (const mouth of ["small", "bow", "thin"]) {
		const who = settled({ seed: 5, sex: -1, age: 30, kinds: { mouth } });
		const { at, drawing } = make(who);
		const lips = ((at[mouth_l! * 3]! - at[mouth_r! * 3]!) / 2) * 1000;
		const drawn = mouthOf({ ...who, mood: {} }, drawing).wide;
		expect(at.every(Number.isFinite)).toBe(true);
		expect(lips).toBeWithin(0.93 * drawn, 1.07 * drawn);
	}
});

test("a mouth half from the side has both of its ends: beside its middle the skin falls back a little, and no more", () => {
	const who = settled({
		seed: 7125,
		age: 24,
		sex: -1,
		blend: "eastAsian",
		portrait: true,
		looks: 0.9,
		drawn: 0.54,
		likeness: 0.64,
		kinds: { contour: "oval", eyes: "own", nose: "own", mouth: "bow" },
		face: { chinWide: 0.32, eyeApart: -0.35, mouthWide: 0.52, noseRoot: 0.35 },
	});
	/** How far the corners about 18 mm aside lie behind the most forward one of the middle. */
	const falls = ({ at }: { at: Float32Array }) => {
		const y = at[model.marks.lip2! * 3 + 1]!;
		const most = (from: number, to: number) => {
			let out = 0;
			for (let v = 0; v < model.head; v++) {
				const x = Math.abs(at[v * 3]!) * 1000;
				if (x < from || x > to || Math.abs(at[v * 3 + 1]! - y) > 0.008)
					continue;
				out = Math.max(out, at[v * 3 + 2]! * 1000);
			}
			return out;
		};
		return most(0, 4) - most(17, 22);
	};
	expect(falls(make(who))).toBeWithin(0, 3);
});

test("half from the side no woman's chin comes to a point nor is her mouth a dot, and a fine face stays finer than a round one", () => {
	/** Half the width of the face near the chin, 1 being that at the eyes. */
	const chin = ({ at }: { at: Float32Array }) => {
		const { iris_l, iris_r, chin } = model.marks as Record<string, number>;
		const eyes = (at[iris_l! * 3 + 1]! + at[iris_r! * 3 + 1]!) / 2;
		const wide = (t: number) => {
			const y = eyes - (eyes - at[chin! * 3 + 1]!) * t;
			let out = 0;
			for (let v = 0; v < model.head; v++)
				if (
					model.at[v * 3 + 2]! > 0.056 &&
					Math.abs(at[v * 3 + 1]! - y) < 0.004
				)
					out = Math.max(out, Math.abs(at[v * 3]!));
			return out;
		};
		return wide(0.85) / wide(0.05);
	};
	const who = (contour: string, sex: number) =>
		settled({
			seed: 5,
			sex,
			age: 28,
			drawn: 0.48,
			likeness: 0.69,
			kinds: { contour, mouth: "bow" },
		});
	for (const sex of [-1, 0]) {
		const round = chin(make(who("round", sex)));
		for (const contour of ["oval", "diamond", "triangle"]) {
			const own = make(who(contour, sex));
			expect(chin(own)).toBeWithin(0.54, round);
			expect(own.drawing.sizes.mouthHalf).toBeGreaterThan(0.34);
		}
	}
});

test("whose hair has gone back over the brow has locks yet, and hair alone goes round a ball", () => {
	const { dress } = dresser(model);
	const person = (bald: string, hat: string) =>
		castOf({
			seed: 3,
			sex: 1,
			age: 52,
			hair: { kind: "backWaves", bald, hat },
		});
	const corners = (bald: string) =>
		dress(person(bald, "none")).pieces.find((it) => it.name === "hair")!.at
			.length;
	expect(corners("receding")).toBeGreaterThan(0.9 * corners("none"));
	const { pieces } = dress(person("receding", "strawHat"));
	expect(pieces.some((it) => it.name === "hat")).toBe(true);
	for (const it of pieces) {
		expect(!!it.ball).toBe(it.name === "hair");
		if (it.ball) expect(it.ball.length).toBe(it.at.length);
	}
});

test("every piece is made of something, by its name", () => {
	const of = (name: string) =>
		finishOf({ name, art: { key: "plain" } } as never).name;
	expect(of("necktie")).toBe("silk");
	expect(of("necklace")).toBe("metal");
	expect(of("top")).not.toBe(of("hat"));
	const beard = finishOf({
		name: "beard",
		art: { key: "beard" },
		ball: new Float32Array(3),
	} as never);
	expect(beard.name).toBe("beard");
	expect(beard.gleams).toBe("");
	expect(
		finishOf({
			name: "hair",
			art: { key: "hair curled" },
			ball: new Float32Array(3),
		} as never).name,
	).toBe("hair true");
});

test("each portrait ages in a stable order across the lids, cheeks, jaw and mouth", () => {
	const person = settled({ seed: 7125, portrait: true, age: 35 });
	for (const age of [12, 28, 64, 75]) {
		expect(Object.values(faceYears({ ...person, age }))).toEqual([
			age,
			age,
			age,
			age,
		]);
	}
	expect(Object.values(faceYears({ ...person, variety: 0 }))).toEqual([
		35, 35, 35, 35,
	]);
	const order = new Set<string>();
	for (let seed = 1; seed <= 24; seed++) {
		const at = (age: number) => faceYears({ ...person, seed, age });
		const early = at(35);
		order.add(early.lids > early.cheeks ? "lids" : "cheeks");
		expect(early.lids > early.cheeks).toBe(at(45).lids > at(45).cheeks);
		expect(at(35)).toEqual(early);
		let before = at(28);
		for (let age = 29; age <= 64; age++) {
			const later = at(age);
			for (const key of ["lids", "jaw", "cheeks", "crease"] as const)
				expect(later[key]).toBeGreaterThan(before[key]);
			before = later;
		}
	}
	expect(order.size).toBe(2);
});

test("adult eyelids and jaw change before the hair goes grey", () => {
	const head = (age: number) => middling({ age }).drawing.sizes;
	const young = head(28),
		thirties = head(35),
		middle = head(48),
		old = head(72);
	expect(young.eyeTall - thirties.eyeTall).toBeGreaterThan(0.02);
	expect(head(32).eyeTall).toBeWithin(thirties.eyeTall, young.eyeTall);
	expect(thirties.eyeTall).toBeGreaterThan(middle.eyeTall);
	expect(young.eyeTall - middle.eyeTall).toBeGreaterThan(0.02);
	expect(middle.eyeTall).toBeGreaterThan(old.eyeTall);
	expect(middle.jawHalf).toBeGreaterThan(young.jawHalf + 0.008);
	expect(middle.jawHalf).toBeLessThan(old.jawHalf);
});

test("shoulder length hair parts round the hood without lifting the crown", () => {
	const { dress } = dresser(model);
	const person = castOf({
		seed: 7125,
		age: 24,
		sex: -1,
		hair: { kind: "shoulder", long: -0.45, full: -0.4, part: 0.68 },
		wear: { top: "hoodie", over: "none" },
	});
	const ends = (top: string) => {
		const { pieces } = dress({ ...person, wear: { ...person.wear, top } });
		const { at, index } = pieces.find((p) => p.name === "hair")!;
		let crown = -Infinity,
			nape = Infinity,
			span = 0;
		for (let i = 0; i < index.length; i += 3)
			for (let j = 0; j < 3; j++) {
				const a = index[i + j]! * 3,
					b = index[i + ((j + 1) % 3)]! * 3;
				span = Math.max(span, Math.abs(at[a + 2]! - at[b + 2]!));
				crown = Math.max(crown, at[a + 1]!);
				if (at[a + 2]! < -0.05) nape = Math.min(nape, at[a + 1]!);
			}
		return { crown, nape, span };
	};
	const hood = ends("hoodie"),
		shirt = ends("tee");
	expect(hood.crown).toBeCloseTo(shirt.crown, 3);
	expect(hood.nape - shirt.nape).toBeWithin(0.025, 0.055);
	expect(hood.span).toBeLessThan(0.16);
});
