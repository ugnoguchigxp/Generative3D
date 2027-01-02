/** What faces say and mouths do, and what the body does with it, in numbers alone. */
import { expect, test } from "bun:test";
import { Quaternion } from "three";
import { blinksIn, opened, shapes, weights } from "../src/acting/faces";
import { expressionTime, feeling } from "../src/acting/feeling";
import { castOf } from "../src/acting/index";
import { maker, readModel, sizeOf } from "../src/people";
import { telling } from "../src/acting/manners";
import { listening, talking, thinking } from "../src/acting/talking";
import type { PersonNow } from "../src/play";
import { speechAt, voiceLevels, voiceMotion } from "../src/play/speech";

const file = `${import.meta.dir}/../src/people/assets/people.bin`;
const model = readModel(await Bun.file(file).bytes());
const make = maker(model);
/** Glad, laughing, surprised, angry, troubled, smirking, sad, relieved, grave, in pain, asleep, and the two mouths. */
const none = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const only = (one: number) => none.map((_, i) => (i === one ? 1 : 0));

test("a face goes over from what it said to what it says, and calm is its own", () => {
	const at = (how: number) =>
		weights({ feels: { mood: "angry", before: "glad", how } }, 1);
	expect(weights({}, 1)).toEqual(none);
	expect(at(0)).toEqual(only(0));
	expect(at(1)).toEqual(only(3));
	const [glad, , , angry] = at(0.5);
	expect(glad! + angry!).toBeCloseTo(1);
	expect(angry).toBeWithin(0.2, 0.8);
	const calmed = weights(
		{ feels: { mood: "calm", before: "troubled", how: 1 } },
		1,
	);
	expect(calmed).toEqual(none);
});

test("a mouth goes only while something is said, and the same whenever it is looked at", () => {
	const mouth = (since: number) =>
		weights({ says: { since, long: 2 } }, 7).slice(-2);
	expect(mouth(0)).toEqual([0, 0]);
	expect(mouth(2)).toEqual([0, 0]);
	const through = Array.from({ length: 40 }, (_, i) => mouth(0.1 + i / 24));
	const open = through.map(([it]) => it!);
	expect(Math.max(...open)).toBeGreaterThan(0.6);
	expect(Math.min(...open)).toBeLessThan(0.1);
	expect(mouth(0.7)).toEqual(mouth(0.7));
});

test("recorded syllables set the opening, even after seeking across a silent stretch", () => {
	const voice = new Float32Array(16000);
	voice.fill(0.02, 1600, 4800).fill(0.001, 4800, 11200).fill(0.2, 11200, 14400);
	const levels = voiceLevels([voice, voice.map((v) => -v)], 16000);
	const mouth = (t: number) => {
		const says = speechAt(t, 1.25, levels);
		const [ah, oh] = weights({ says }, 7).slice(-2);
		return ah! + oh!;
	};
	const loud = mouth(0.81);
	expect(loud).toBeGreaterThan(0.9);
	expect(mouth(0.2)).toBeWithin(0.15, 0.5);
	for (const t of [0, 0.44, 0.51, 0.64, 1.1]) expect(mouth(t)).toBe(0);
	expect(mouth(0.81)).toBe(loud);
	expect(speechAt(0.01, 1, "0z").strength).toBeCloseTo(0.5);
	expect(
		speechAt(0.5, 1, voiceLevels([new Float32Array(8000)], 8000)).strength,
	).toBe(0);
	expect(speechAt(0.5, 1)).toEqual({ since: 0.5, long: 1 });
});

test("the recording changes only the speaking mouth, leaving surprise, smiles and other actions alone", () => {
	const says = { since: 0.3, long: 1, strength: 0 };
	for (const mood of ["surprised", "glad", "smirk"] as const) {
		const feels = { before: "calm", mood, how: 1 } as const;
		expect(weights({ feels, says }, 5)).toEqual(weights({ feels }, 5));
	}
	const loud = { ...says, strength: 1 };
	const pain = { before: "calm", mood: "pained", how: 1 } as const;
	expect(weights({ feels: pain, says: loud }, 5)).toEqual(
		weights({ feels: pain }, 5),
	);
	expect(weights({ gapes: 0.7, says: loud }, 5)).toEqual(
		weights({ gapes: 0.7 }, 5),
	);
});

test.each([{ seed: 1 }, { seed: 12, sex: -1, age: 85 }, { seed: 5, age: 6 }])(
	"every mood and either mouth changes the face of %o",
	(who) => {
		const all = shapes(make, castOf(who), model);
		const size = sizeOf(castOf(who));
		expect(all.length).toBe(none.length);
		for (const shape of all) {
			expect(shape.every(Number.isFinite)).toBe(true);
			const most = shape.reduce((far, it) => Math.max(far, Math.abs(it)), 0);
			// (A child's eyes are drawn taller: their lids go farther to shut them.)
			expect(most * size).toBeWithin(0.0005, size < 1 ? 0.037 : 0.03);
		}
	},
);

test.each([{ seed: 1 }, { seed: 12, sex: -1, age: 85 }, { seed: 5, age: 6 }])(
	"pain shuts the eyes by itself, about as far as a blink, and no blink comes on top: %o",
	(who) => {
		const person = castOf(who);
		const own = make(person).at;
		const lids = model.lids.flatMap((it) => [...it]);
		const down = (by: (i: number) => number) =>
			lids.reduce((sum, v) => sum - by(v * 3 + 1), 0) / lids.length;
		const shut = make({
			...person,
			mood: { ...person.mood, blinkLeft: 1, blinkRight: 1 },
		}).at;
		const blink = down((i) => shut[i]! - own[i]!);
		const pain = shapes(make, person, model)[9]!;
		expect(down((i) => pain[i]!) / blink).toBeWithin(0.7, 1.2);
		expect(blinksIn(only(9))).toBe(0);
		expect(blinksIn(none)).toBe(1);
	},
);

test("whoever laughs by nature has their eyes shut all the way as well, once they sleep", () => {
	const lids = model.lids.flatMap((it) => [...it]);
	const down = (by: (i: number) => number) =>
		lids.reduce((sum, v) => sum - by(v * 3 + 1), 0) / lids.length;
	for (const seed of [18814, 103]) {
		const person = castOf({ seed });
		expect(person.mood.laugh).toBeGreaterThan(0);
		const own = make(person).at;
		const shut = make({
			...person,
			mood: { ...person.mood, blinkLeft: 1, blinkRight: 1 },
		}).at;
		const blink = shut.map((it, i) => it - own[i]!);
		const all = shapes(make, person, model);
		const under = all[10]!;
		const goes = blinksIn(only(10), opened(person, blink, all));
		expect(
			down((i) => under[i]! + goes * blink[i]!) / down((i) => blink[i]!),
		).toBeWithin(0.9, 1.12);
		// (Their own face is as it was.)
		expect(blinksIn(none, opened(person, blink, all))).toBe(1);
	}
	expect(opened(castOf({ seed: 1 }), [], [])).toEqual([]);
});

test("one corner of the mouth goes up in a smirk, and the other stays", () => {
	const person = castOf({ seed: 1 });
	const { at } = make({ ...person, mood: {} });
	const smirk = shapes(make, person, model)[5]!;
	const up = { left: 0, right: 0 };
	for (let i = 0; i < at.length; i += 3) {
		const [x, y, z] = [at[i]!, at[i + 1]!, at[i + 2]!];
		// (The mouth and the cheeks beside it: under the nose, before the ears.)
		if (y > 1.52 || y < 1.44 || z < 0.1 || Math.abs(x) < 0.015) continue;
		const side = x > 0 ? "left" : "right";
		up[side] = Math.max(up[side], smirk[i + 1]!);
	}
	expect(up.left).toBeGreaterThan(0.004);
	expect(up.left).toBeLessThan(0.009);
	expect(up.right).toBeLessThan(0.4 * up.left);
});

test("a smirk tips the head a little and settles without a shrug", () => {
	const degrees = (q: Quaternion) =>
		(q.angleTo(new Quaternion()) * 180) / Math.PI;
	const at = (how: number) =>
		feeling({ before: "calm", mood: "smirk", how, since: how }, how, 0)!;
	const peak = at(0.5);
	expect(degrees(peak.nod)).toBeWithin(4, 9);
	expect(degrees(peak.shoulder(1))).toBeLessThan(4);
	expect(degrees(at(1).nod)).toBeWithin(1, 3.5);
	expect(degrees(at(1).shoulder(1))).toBeCloseTo(0);
});

test("the body stirs while a face changes, less with full hands, and is still again after", () => {
	const still = new Quaternion();
	const bent = (how: number, busy = 0) =>
		feeling({ mood: "surprised", before: "calm", how }, 3, busy)?.chest.angleTo(
			still,
		) ?? 0;
	expect(bent(0)).toBeCloseTo(0);
	expect(bent(0.4)).toBeGreaterThan(0.1);
	expect(bent(0.4, 1)).toBeWithin(0.02, bent(0.4));
	expect(bent(0.999)).toBeLessThan(0.01);
	expect(bent(1)).toBe(0);
	expect(
		feeling({ mood: "calm", before: "glad", how: 0.5 }, 3, 0),
	).toBeUndefined();
});

test("mouth shapes follow resonances at equal volume and close on a muted consonant", () => {
	const bands: [string, number[]][] = [
		["a", [750, 1250]],
		["i", [250, 2250]],
		["u", [250, 1125]],
		["e", [500, 2000]],
		["o", [500, 1000]],
		["m", [187.5]],
		["s", [3250]],
	];
	const sound = Float32Array.from({ length: 3200 * bands.length }, (_, i) => {
		const peaks = bands[Math.floor(i / 3200)]![1];
		return (
			peaks.reduce((v, hz) => v + Math.sin((2 * Math.PI * i * hz) / 16000), 0) /
			Math.sqrt(peaks.length)
		);
	});
	const { levels, shapes } = voiceMotion([sound, sound.map((v) => -v)], 16000);
	expect(shapes.length).toBe(levels.length);
	const at = (t: number) => speechAt(t, 1.4, levels, shapes);
	const first = at(0.1);
	for (const [i, [expected]] of bands.entries())
		expect(shapes[i * 10 + 5]).toBe(expected);
	expect(at(1.1).strength).toBeGreaterThan(0.7);
	expect(weights({ says: at(1.1) }, 1)).toEqual(none);
	expect(weights({ says: at(1.4) }, 1)).toEqual(none);
	expect(at(0.1)).toEqual(first);
	expect(at(0.3).mouth!.spread).toBeGreaterThan(at(0.9).mouth!.spread);
	expect(at(0.5).mouth!.oh).toBeGreaterThan(at(0.1).mouth!.oh);
});

test("a shared reaction can start in the head or the mouth and still end on the same cue", () => {
	const feels = { mood: "smirk", before: "calm", how: 0.13 } as const;
	expect(expressionTime(feels, 7305)).toBeGreaterThan(
		expressionTime(feels, 7305, true),
	);
	expect(expressionTime(feels, 90318)).toBeLessThan(
		expressionTime(feels, 90318, true),
	);
	for (const seed of [7305, 90318, 7661, 7636]) {
		expect(weights({ feels: { ...feels, how: 1 } }, seed)).toEqual(only(5));
		expect(weights({ feels: { ...feels, how: 0 } }, seed)).toEqual(none);
	}
	const tilt = (seed: number) =>
		feeling({ ...feels, how: 0.5 }, 0.3, 0, seed)!.nod.z;
	expect(tilt(7661) * tilt(90318)).toBeLessThan(0);
});

test("details keep explicit features and change independently of costume and age", () => {
	const asked = {
		seed: 612,
		portrait: true,
		face: { jawWide: 0.3, mouthWide: 0, noseTipHeight: 0 },
		look: { browArch: 0 },
	};
	const a = castOf(asked),
		b = castOf({ ...asked, age: 48, wear: { top: "hoodie" } });
	expect(a.face.mouthWide).toBe(0);
	expect(a.look.browArch).toBe(0);
	expect(a.face.noseTipHeight).toBe(0);
	expect(a.face.jawWide).toBe(0.3);
	expect(a.face).toEqual(b.face);
	expect(a.face.lipUpperFull).not.toBe(
		castOf({ ...asked, seed: 2566 }).face.lipUpperFull,
	);
});

test("a listener's lids lead the chin, with no extra nod during an action", () => {
	const at = (how: number, other: Partial<PersonNow> = {}) =>
		listening({ at: [0, 0], yaw: 0, listens: { how, tilt: -0.7 }, ...other });
	const angle = (how: number) => at(how)!.nod.angleTo(new Quaternion());
	for (const t of [0, 1]) {
		expect(at(t)!.lids).toBe(0);
		expect(angle(t)).toBeCloseTo(0);
	}
	expect(at(0.28)!.lids).toBeWithin(0.1, 0.21);
	expect(at(0.28)!.lids).toBeGreaterThan(at(0.5)!.lids);
	expect(angle(0.28)).toBeLessThan(angle(0.5));
	expect(angle(0.5)).toBeWithin(0.02, 0.05);
	expect(at(0.5, { nods: 0 })).toBeUndefined();
	expect(at(0.5, { says: { since: 0, long: 2 } })).toBeUndefined();
	expect(
		at(0.5, { gesture: { how: "doze", since: 1, long: 2 } }),
	).toBeUndefined();
});

test("a repeated line and smile vary by onset and reproduce on seek", () => {
	const seed = 7125;
	const talk = (cue: number) =>
		talking({ since: 0.5, long: 3 }, seed, 0, cue + 0.5, "left")!;
	const a = talk(1),
		b = talk(4);
	expect(a.hand).toBe("left");
	expect(b.hand).toBe(a.hand);
	expect(b.beat).not.toEqual(a.beat);
	expect(a.nod.angleTo(b.nod)).toBeGreaterThan(0.005);
	expect(talk(1)).toEqual(a);
	const smile = (cue: number, how: number) => {
		const feels = {
			mood: "smirk",
			before: "calm",
			how,
			cue,
			since: how,
		} as const;
		return {
			face: weights({ feels }, seed),
			head: feeling(feels, how + cue, 0, seed)?.nod,
		};
	};
	const first = smile(1, 0.4);
	expect(smile(4, 0.4).face).not.toEqual(first.face);
	expect(smile(4, 0.4).head).not.toEqual(first.head);
	expect(smile(1, 0.4)).toEqual(first);
	for (const t of [0, 1]) expect(smile(1, t)).toEqual(smile(4, t));
});

test("a reserved speaker lets the head lead some lines and the hand joins later", () => {
	const beat = (cue: number, since: number, busy = 0) =>
		talking({ since, long: 3 }, 90318, busy, cue + since)!;
	const quiet = beat(3, 0.5);
	expect(quiet.much).toBeLessThan(0.1);
	expect(quiet.nod.angleTo(new Quaternion())).toBeGreaterThan(0.005);
	expect(beat(2, 0.5).much).toBeGreaterThan(0.8);
	expect(beat(3, 1.5).much).toBeGreaterThan(0.5);
	expect(beat(3, 1.5, 1).much).toBe(0);
	expect(beat(3, 0.5)).toEqual(quiet);
	for (const t of [0, 3]) expect(beat(3, t).much).toBe(0);
});

test("a breath leads a smile without pulling busy shoulders or changing the held pose", () => {
	const pose = (seed: number, cue: number, how: number, busy = 0) =>
		feeling(
			{ before: "calm", mood: "smirk", cue, how, since: how },
			cue + how,
			busy,
			seed,
		);
	const early = pose(7661, 1, 0.11)!;
	expect(early.nod.angleTo(new Quaternion())).toBeCloseTo(0);
	expect(early.chest.angleTo(new Quaternion())).toBeWithin(0.01, 0.06);
	expect(early.shoulder(1).z * early.shoulder(-1).z).toBeGreaterThan(0);
	expect(early.chest.y * pose(7125, 1, 0.11)!.chest.y).toBeLessThan(0);
	expect(early.chest.y * pose(7661, 4, 0.11)!.chest.y).toBeLessThan(0);
	expect(pose(7661, 1, 0.11, 1)).toBeUndefined();
	expect(pose(7661, 1, 0)).toBeUndefined();
	expect(pose(7661, 1, 1)!.chest).toEqual(pose(7661, 4, 1)!.chest);
	expect(pose(7661, 1, 0.11)!.chest).toEqual(early.chest);
});

test("a breath prepares the shoulders before a change of expression and subsides before the peak", () => {
	for (const mood of [
		"angry",
		"blazing",
		"surprised",
		"troubled",
		"sad",
		"grave",
		"smitten",
	] as const) {
		const at = (cue: number, how: number, busy = 0) =>
			feeling({ before: "calm", mood, how, since: how, cue }, how, busy, 7661);
		const early = at(1, 0.11)!;
		expect(early.nod).toEqual(new Quaternion());
		expect(early.chest.angleTo(new Quaternion())).toBeWithin(0.004, 0.04);
		expect(early.shoulder(1).angleTo(new Quaternion())).toBeWithin(0.005, 0.05);
		expect(at(1, 0.11, 1)).toBeUndefined();
		expect(at(4, 0.11)!.chest.angleTo(early.chest)).toBeGreaterThan(0.002);
		for (const how of [0, 0.5, 1]) {
			expect(at(1, how)?.chest).toEqual(at(4, how)?.chest);
			expect(at(1, how)?.shoulder(-1)).toEqual(at(4, how)?.shoulder(-1));
		}
		expect(at(1, 0.11)!.chest).toEqual(early.chest);
	}
});

test("a restrained smile can shift across the chest without changing the held pose or a working arm", () => {
	const at = (cue: number, how: number, busy = 0) =>
		feeling(
			{ before: "calm", mood: "smirk", cue, how, since: how },
			how,
			busy,
			90318,
		)!;
	const [a, b] = [158.561, 630.272] as const;
	const first = at(a, 0.4),
		second = at(b, 0.4);
	expect(first.chest.z * second.chest.z).toBeLessThan(0);
	expect(first.shoulder(1).angleTo(second.shoulder(1))).toBeGreaterThan(0.05);
	expect(at(a, 1).chest).toEqual(at(b, 1).chest);
	expect(at(a, 1).shoulder(1)).toEqual(at(b, 1).shoulder(1));
	// With hands occupied, the timing can differ but there is no added sway.
	for (const cue of [a, b]) {
		expect(at(cue, 0.11, 1).shoulder(1).angleTo(new Quaternion())).toBeLessThan(
			0.00002,
		);
		expect(Math.abs(at(cue, 0.4, 1).chest.z)).toBeLessThan(0.002);
	}
});

test("a small mouth keeps its corners and explicit lower-face settings win", () => {
	const asked = {
		seed: 612,
		portrait: true,
		age: 26,
		sex: -1,
		kinds: { mouth: "small" },
		face: { noseRoot: 0.2 },
	};
	const a = castOf(asked);
	const b = castOf({ ...asked, seed: 2566 });
	expect(a.face.chinLong).not.toBe(b.face.chinLong);
	expect(a.face.chinOut).not.toBe(b.face.chinOut);
	expect(make(a).drawing.sizes.mouthHalf).toBeGreaterThan(0.34);
	expect(castOf({ ...a }).face).toEqual(a.face);
	const face = {
		...asked.face,
		chinWide: 0,
		chinLong: -0.2,
		chinOut: 0,
		mouthUp: 0,
		lipLowerFull: 0,
	};
	expect(castOf({ ...asked, face }).face).toMatchObject(face);
});

test("doubt lifts the chin to one side and understanding dips it without speech or a smirk", () => {
	const mark = (reaction: "understand" | "doubt", how = 0.5) => ({
		reaction,
		how,
		tilt: 0.35,
	});
	const head = (cue: ReturnType<typeof mark>) =>
		listening({ at: [0, 0], yaw: 0, listens: cue })!.nod;
	const doubt = mark("doubt"),
		nod = mark("understand");
	expect(head(doubt).x).toBeLessThan(0);
	expect(head(nod).x).toBeGreaterThan(0);
	expect(Math.abs(head(doubt).z)).toBeGreaterThan(Math.abs(head(nod).z) + 0.02);
	expect(weights({}, 1, doubt)[4]).toBeGreaterThan(0.4);
	expect(weights({}, 1, nod)[7]).toBeGreaterThan(0.25);
	for (const cue of [doubt, nod]) {
		const face = weights({}, 1, cue);
		expect(face[5]).toBe(0);
		expect(face.slice(-2)).toEqual([0, 0]);
		for (const how of [0, 1]) {
			const end = { ...cue, how };
			expect(head(end).angleTo(new Quaternion())).toBeCloseTo(0);
			expect(weights({}, 1, end)).toEqual(none);
		}
	}
	const feel = (mood: "sad" | "troubled") =>
		feeling({ mood, before: "calm", how: 1, since: 1 }, 1, 0)!;
	expect(feel("sad").nod.x).toBeGreaterThan(feel("troubled").nod.x);
	expect(Math.abs(feel("troubled").nod.z)).toBeGreaterThan(
		Math.abs(feel("sad").nod.z),
	);
});

test("doubt, bewilderment and wariness have different brows and head turns", () => {
	const head = (reaction: "doubt" | "wary") =>
		listening(
			{
				at: [0, 0],
				yaw: 0,
				listens: { reaction, how: 0.5, tilt: 0.4 },
			},
			21,
		)!;
	const face = (reaction: "doubt" | "wary") =>
		weights({}, 21, { reaction, how: 0.5, tilt: 0.4 });
	const troubled = weights(
		{ feels: { mood: "troubled", before: "calm", how: 1 } },
		21,
	);
	expect(troubled).toEqual(only(4));
	expect(face("doubt")[4]).toBeGreaterThan(face("doubt")[3]!);
	expect(face("wary")[3]).toBeGreaterThan(face("doubt")[3]!);
	expect(face("wary")[4]).toBe(0);
	expect(head("doubt").nod.x).toBeLessThan(0);
	expect(head("wary").nod.x).toBeGreaterThan(0);
	expect(Math.abs(head("wary").nod.y)).toBeGreaterThan(0.02);
	for (const kind of ["doubt", "wary"] as const) {
		expect(face(kind)[5]).toBe(0);
		expect(face(kind).slice(-2)).toEqual([0, 0]);
	}
});

test("a reply keeps a trace in the brows without reshaping the recorded syllable", () => {
	const trace = { reaction: "doubt", amount: 0.8, tilt: 0.4 } as const;
	const says = {
		since: 0.15,
		long: 2,
		strength: 0.8,
		mouth: { ah: 0.75, oh: 0.25, spread: 0.1 },
	};
	const reply = weights({ says }, 10, undefined, trace);
	expect(reply.slice(-2)).toEqual(weights({ says }, 10).slice(-2));
	for (const reaction of ["listen", "wary", "doubt", "understand"] as const) {
		for (const amount of [1, 0.65, 0.2, 0]) {
			const held = weights({ says }, 10, undefined, {
				...trace,
				reaction,
				amount,
			});
			expect(held.slice(-2)).toEqual(weights({ says }, 10).slice(-2));
			if (!amount) expect(held).toEqual(weights({ says }, 10));
		}
	}
	expect(reply[4]).toBeWithin(0.1, 0.2);
	expect(
		weights(
			{ gesture: { how: "search", since: 0, long: 2 } },
			10,
			undefined,
			trace,
		)[4],
	).toBe(reply[4]);
	const now: PersonNow = { at: [0, 0], yaw: 0, says, lingers: trace };
	expect(listening(now, 10)!.nod.x).toBeLessThan(0);
	const turn: PersonNow = {
		...now,
		walk: {
			way: [{ at: now.at, yaw: 0, gone: 0, pace: 0, when: 0 }],
			gone: 0,
			pace: 0,
			mood: "calm",
		},
	};
	expect(listening(turn, 10)!.nod).toEqual(listening(now, 10)!.nod);
	const thinking = (since: number) =>
		listening({ ...now, gesture: { how: "think", since, long: 2 } }, 10)!.nod;
	expect(thinking(0)).toEqual(listening(turn, 10)!.nod);
	expect(thinking(0.25)).toEqual(new Quaternion());
	expect(listening({ ...now, nods: 0.3 }, 10)!.nod).toEqual(new Quaternion());
	expect(weights({ says }, 10, undefined, { ...trace, amount: 0 })).toEqual(
		weights({ says }, 10),
	);
});

test("the same actor leads a troubled expression the same way after seeking", () => {
	const mood = {
		mood: "troubled",
		before: "calm",
		how: 0.46,
		since: 0.3,
	} as const;
	const at = (seed: number) => feeling(mood, 0.3, 0, seed)!;
	const a = at(7125),
		b = at(7662);
	expect(a.nod.angleTo(b.nod)).toBeGreaterThan(0.01);
	expect(a.shoulder(1).angleTo(b.shoulder(1))).toBeGreaterThan(0.001);
	expect(at(7125).nod).toEqual(a.nod);
	expect(weights({ feels: mood }, 7125)).not.toEqual(
		weights({ feels: mood }, 7662),
	);
});

test("a thinking glance returns before the hand drops and differs by actor", () => {
	const glance = (seed: number, since: number) =>
		thinking({ since, long: 3 }, seed);
	const left = glance(7125, 0.5);
	const right = glance(90318, 0.5);
	expect(left.left).toBeGreaterThan(5);
	expect(right.left).toBeLessThan(-5);
	expect(left.down).toBeGreaterThan(4);
	expect(glance(7125, 0.15).down).toBeGreaterThan(glance(1, 0.15).down);
	for (const since of [0, 2, 3]) {
		expect(Math.abs(glance(90318, since).left)).toBe(0);
		expect(glance(7125, since).down).toBe(0);
	}
	expect(glance(7125, 0.5)).toEqual(left);
});

test("a question leads with one shoulder, opening the arms releases it", () => {
	const tell = (seed: number, how: "ask" | "open", since: number) =>
		telling({ how, long: 2.4, much: 0.8, since }, seed)!;
	const ask = tell(7661, "ask", 0.4);
	const open = tell(7661, "open", 0.4);
	expect(ask.fore).toBeGreaterThan(2);
	expect(open.fore).toBeLessThan(-2);
	expect(ask.shift * open.shift).toBeLessThan(0);
	expect(ask.turn * open.turn).toBeLessThan(0);
	expect(ask.much).toBeGreaterThan(tell(1, "ask", 0.4).much);
	for (const t of [0, 2.4]) {
		const end = tell(7661, "ask", t);
		expect(Math.abs(end.shift) + Math.abs(end.turn) + end.much).toBe(0);
	}
	expect(tell(7661, "ask", 0.4)).toEqual(ask);
});

test("cheeks, jaw and profile distinguish portraits and respect explicit zeroes", () => {
	const part = { portrait: true, face: { mouthWide: 0.3 } };
	const a = castOf({ ...part, seed: 33 });
	const b = castOf({ ...part, seed: 70 });
	const fixed = {
		cheekboneOut: 0,
		cheekboneFront: 0,
		cheekFull: 0,
		jawCorner: 0,
		jawLong: 0,
		noseTipOut: 0,
		mouthOut: 0,
		lipBow: 0,
		eyeApart: 0,
	};
	const chosen = castOf({
		seed: 33,
		portrait: true,
		face: { ...part.face, ...fixed },
	});
	for (const key of Object.keys(fixed)) {
		expect(a.face[key]).toBeNumber();
		expect(a.face[key]).not.toBe(b.face[key]);
		expect(chosen.face[key]).toBe(0);
	}
	expect(a.face.mouthWide).toBe(b.face.mouthWide);
	expect(castOf({ ...part, seed: 33, age: 68 }).face).toEqual(a.face);
});
